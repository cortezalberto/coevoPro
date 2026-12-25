"""Cargos particulares (R14, D-025): un importe contra una sola unidad,
nunca repartido (D2). Mismo patrón CRUD + auditoría que `gastos.py`.
"""

from datetime import date
from typing import Any
from uuid import UUID

from pydantic import ValidationError
from sqlalchemy import text
from sqlalchemy.orm import Session

from proptech_core.acceso.aplicacion.auditoria import accion_sensible, registrar
from proptech_core.acceso.dominio.eventos import EventoDelGasto
from proptech_core.acceso.dominio.identidad import Identidad
from proptech_core.compartido.dinero import Dinero, sumar
from proptech_core.complejos.aplicacion.lectura import (
    cargar_complejo,
    cargar_unidad,
    unidades_por_identificador,
)
from proptech_core.gastos.aplicacion.errores import (
    EntradaInvalida,
    ImportacionInvalida,
    NoEncontrado,
    error_de_validacion,
    transaccion,
)
from proptech_core.gastos.aplicacion.periodos import (
    PeriodoEmitidoFn,
    primer_periodo_no_emitido,
)
from proptech_core.gastos.dominio.cargo_particular import DatosCargoParticular
from proptech_core.gastos.puertos import FilaCargoImportada, LectorDePlanillaDeCargos

#: Los mismos topes que la importación del padrón.
LIMITE_DE_BYTES = 2 * 1024 * 1024
LIMITE_DE_FILAS = 2000
_MOTIVO_DE_IMPORTACION = "importado desde planilla"
_ESTADOS_EDITABLES = ("borrador",)
_CAMPOS_BLOQUEADOS_SI_APROBADO = ("importe", "unidad_id", "periodo")
_COLUMNAS_CARGO = (
    "id, complejo_id, unidad_id, concepto, importe::text AS importe, periodo, motivo, estado"
)


def cargar_cargo(sesion: Session, cargo_id: UUID) -> dict[str, Any] | None:
    fila = (
        sesion.execute(
            text(f"SELECT {_COLUMNAS_CARGO} FROM cargo_particular WHERE id=:id"),  # noqa: S608
            {"id": cargo_id},
        )
        .mappings()
        .first()
    )
    return None if fila is None else dict(fila)


_SENTENCIA_LISTAR_CARGOS = (
    f"SELECT {_COLUMNAS_CARGO} FROM cargo_particular "  # noqa: S608
    "WHERE complejo_id=:id ORDER BY periodo DESC"
)


def listar_cargos(sesion: Session, complejo_id: UUID) -> list[dict[str, Any]]:
    return [
        dict(f)
        for f in sesion.execute(
            text(_SENTENCIA_LISTAR_CARGOS),
            {"id": complejo_id},
        ).mappings()
    ]


def _validar_unidad(sesion: Session, unidad_id: UUID, complejo_id: UUID) -> None:
    #: R14: a diferencia de categoría/grupo en `gasto` (422), una unidad de
    #: otro edificio da 404 — la unidad es el recurso al que pertenece el
    #: cargo, no una referencia suelta (spec `cargos-particulares`, "Unidad
    #: de otro edificio").
    unidad = cargar_unidad(sesion, unidad_id)
    if unidad is None or unidad.complejo_id != complejo_id:
        raise NoEncontrado()


@accion_sensible(EventoDelGasto.CREAR_CARGO_PARTICULAR)
def crear_cargo_particular(
    sesion: Session,
    identidad: Identidad,
    *,
    complejo_id: UUID,
    datos: dict[str, Any],
    request_id: UUID,
) -> UUID:
    try:
        entrada = DatosCargoParticular.model_validate(datos)
    except ValidationError as error:
        raise error_de_validacion(error) from None
    _validar_unidad(sesion, entrada.unidad_id, complejo_id)
    with transaccion(sesion, {}):
        cargo_id = UUID(
            str(
                sesion.execute(
                    text(
                        "INSERT INTO cargo_particular (administracion_id, complejo_id, "
                        "unidad_id, concepto, importe, periodo, motivo) "
                        "VALUES (:admin, :complejo, :unidad_id, :concepto, :importe, "
                        ":periodo, :motivo) RETURNING id"
                    ),
                    {
                        "admin": identidad.administracion_id,
                        "complejo": complejo_id,
                        "unidad_id": entrada.unidad_id,
                        "concepto": entrada.concepto,
                        "importe": entrada.importe.a_texto(),
                        "periodo": entrada.periodo,
                        "motivo": entrada.motivo,
                    },
                ).scalar_one()
            )
        )
        registrar(
            sesion,
            identidad,
            EventoDelGasto.CREAR_CARGO_PARTICULAR,
            entidad="cargo_particular",
            entidad_id=cargo_id,
            request_id=request_id,
            detalle={"complejo_id": str(complejo_id), "unidad_id": str(entrada.unidad_id)},
        )
    return cargo_id


@accion_sensible(EventoDelGasto.EDITAR_CARGO_PARTICULAR)
def editar_cargo_particular(
    sesion: Session,
    identidad: Identidad,
    *,
    cargo_id: UUID,
    cambios: dict[str, Any],
    request_id: UUID,
) -> None:
    with transaccion(sesion, {}):
        fila = (
            sesion.execute(
                text("SELECT * FROM cargo_particular WHERE id=:id FOR UPDATE"), {"id": cargo_id}
            )
            .mappings()
            .first()
        )
        if fila is None:
            raise NoEncontrado()
        if fila["estado"] not in _ESTADOS_EDITABLES and any(
            campo in cambios for campo in _CAMPOS_BLOQUEADOS_SI_APROBADO
        ):
            raise EntradaInvalida(
                "estado", "un cargo aprobado no puede cambiar importe, unidad ni período"
            )
        valores = {
            "unidad_id": fila["unidad_id"],
            "concepto": fila["concepto"],
            "importe": Dinero(str(fila["importe"])),
            "periodo": fila["periodo"],
            "motivo": fila["motivo"],
            **cambios,
        }
        try:
            entrada = DatosCargoParticular.model_validate(valores)
        except ValidationError as error:
            raise error_de_validacion(error) from None
        _validar_unidad(sesion, entrada.unidad_id, fila["complejo_id"])
        nuevos = {
            "unidad_id": entrada.unidad_id,
            "concepto": entrada.concepto,
            "importe": entrada.importe.a_texto(),
            "periodo": entrada.periodo,
            "motivo": entrada.motivo,
        }
        anteriores = {
            "unidad_id": fila["unidad_id"],
            "concepto": fila["concepto"],
            "importe": Dinero(str(fila["importe"])).a_texto(),
            "periodo": fila["periodo"],
            "motivo": fila["motivo"],
        }
        campos = sorted(k for k, v in nuevos.items() if v != anteriores[k])
        if not campos:
            return
        sesion.execute(
            text(
                "UPDATE cargo_particular SET unidad_id=:unidad_id, concepto=:concepto, "
                "importe=:importe, periodo=:periodo, motivo=:motivo WHERE id=:id"
            ),
            {**nuevos, "id": cargo_id},
        )
        registrar(
            sesion,
            identidad,
            EventoDelGasto.EDITAR_CARGO_PARTICULAR,
            entidad="cargo_particular",
            entidad_id=cargo_id,
            request_id=request_id,
            detalle={"complejo_id": str(fila["complejo_id"]), "campos": campos},
        )


@accion_sensible(EventoDelGasto.APROBAR_CARGO_PARTICULAR)
def aprobar_cargo_particular(
    sesion: Session,
    identidad: Identidad,
    *,
    cargo_id: UUID,
    request_id: UUID,
    es_periodo_emitido: PeriodoEmitidoFn,
) -> None:
    """Si el período del cargo ya se emitió, el cargo pasa al primero sin emitir, como los gastos
    (P36, D-141): si no, quedaría afuera de todas las liquidaciones."""
    with transaccion(sesion, {}):
        #: El candado del período (el mismo que toma emitir), antes que el del cargo.
        propio = sesion.execute(
            text("SELECT complejo_id FROM cargo_particular WHERE id=:id"), {"id": cargo_id}
        ).scalar_one_or_none()
        if propio is None or cargar_complejo(sesion, propio, bloquear=True) is None:
            raise NoEncontrado()
        fila = (
            sesion.execute(
                text(
                    "SELECT complejo_id, unidad_id, estado, periodo FROM cargo_particular "
                    "WHERE id=:id FOR UPDATE"
                ),
                {"id": cargo_id},
            )
            .mappings()
            .first()
        )
        if fila is None:
            raise NoEncontrado()
        if fila["estado"] == "aprobado":
            return
        periodo = primer_periodo_no_emitido(
            sesion, fila["complejo_id"], fila["periodo"], es_periodo_emitido
        )
        sesion.execute(
            text("UPDATE cargo_particular SET estado='aprobado', periodo=:periodo WHERE id=:id"),
            {"id": cargo_id, "periodo": periodo},
        )
        registrar(
            sesion,
            identidad,
            EventoDelGasto.APROBAR_CARGO_PARTICULAR,
            entidad="cargo_particular",
            entidad_id=cargo_id,
            request_id=request_id,
            detalle={
                "complejo_id": str(fila["complejo_id"]),
                "unidad_id": str(fila["unidad_id"]),
                **({"periodo_pedido": fila["periodo"]} if periodo != fila["periodo"] else {}),
            },
        )


def cargos_aprobados_del_periodo(
    sesion: Session, complejo_id: UUID, periodo: date
) -> dict[str, Any]:
    """D2: líneas propias por unidad, nunca mezcladas con los gastos por
    grupo, nunca en la base prorrateable de R13."""
    filas = (
        sesion.execute(
            text(
                "SELECT id, unidad_id, concepto, importe::text AS importe FROM cargo_particular "
                "WHERE complejo_id=:complejo AND periodo=:periodo AND estado='aprobado'"
            ),
            {"complejo": complejo_id, "periodo": periodo},
        )
        .mappings()
        .all()
    )
    unidades: dict[str, list[dict[str, Any]]] = {}
    for fila in filas:
        unidades.setdefault(str(fila["unidad_id"]), []).append(
            {"id": str(fila["id"]), "concepto": fila["concepto"], "importe": fila["importe"]}
        )
    return {
        "periodo": periodo.isoformat(),
        "total": sumar(Dinero(fila["importe"]) for fila in filas).a_texto(),
        "unidades": {
            unidad_id: {
                "cargos": cargos,
                "total": sumar(Dinero(c["importe"]) for c in cargos).a_texto(),
            }
            for unidad_id, cargos in unidades.items()
        },
    }


def _cargos_ya_importados(
    sesion: Session, complejo_id: UUID, periodo: date
) -> set[tuple[UUID, str, str]]:
    """`(unidad, concepto, importe)` de lo ya importado de una planilla para ese período."""
    filas = sesion.execute(
        text(
            "SELECT unidad_id, concepto, importe::text AS importe FROM cargo_particular "
            "WHERE complejo_id=:complejo AND periodo=:periodo AND motivo=:motivo"
        ),
        {"complejo": complejo_id, "periodo": periodo, "motivo": _MOTIVO_DE_IMPORTACION},
    )
    return {(UUID(str(f.unidad_id)), f.concepto, Dinero(f.importe).a_texto()) for f in filas}


def _validar_fila(
    fila: FilaCargoImportada,
    periodo: date,
    unidades: dict[str, UUID],
    ya_importados: set[tuple[UUID, str, str]],
) -> DatosCargoParticular | str:
    """El cargo de la fila, o el motivo por el que no se puede importar."""
    if not fila.unidad_identificador:
        return "falta la unidad"
    unidad_id = unidades.get(fila.unidad_identificador)
    if unidad_id is None:
        return f"la unidad '{fila.unidad_identificador}' no existe en este edificio"
    try:
        entrada = DatosCargoParticular.model_validate(
            {
                "unidad_id": unidad_id,
                "concepto": fila.concepto,
                "importe": fila.importe,
                "periodo": periodo,
                "motivo": _MOTIVO_DE_IMPORTACION,
            }
        )
    except ValidationError as error:
        campos = sorted({".".join(map(str, e["loc"])) for e in error.errors()})
        return f"dato inválido: {', '.join(campos)}"
    if (entrada.unidad_id, entrada.concepto, entrada.importe.a_texto()) in ya_importados:
        return "ya se importó un cargo igual para esta unidad en este período"
    return entrada


@accion_sensible(EventoDelGasto.IMPORTAR_CARGOS_PARTICULARES)
def importar_cargos_particulares(
    sesion: Session,
    identidad: Identidad,
    *,
    complejo_id: UUID,
    lector: LectorDePlanillaDeCargos,
    contenido: bytes,
    periodo: date,
    request_id: UUID,
) -> int:
    """D6: todo o nada. El caso de uso no sabe que existe Excel — `lector`
    es el puerto; un test lo dobla con una lista fija de filas.

    Una fila igual a un cargo que ya se importó para ese período se rechaza: subir dos veces la
    misma planilla cobraría dos veces. Dos filas iguales dentro de una planilla sí entran, y un
    cargo repetido a propósito se carga a mano."""
    if len(contenido) > LIMITE_DE_BYTES:
        raise ImportacionInvalida([{"fila": 1, "motivo": "la planilla supera los 2 MB"}])
    filas_crudas = lector.leer(contenido)
    if len(filas_crudas) > LIMITE_DE_FILAS:
        raise ImportacionInvalida(
            [
                {
                    "fila": LIMITE_DE_FILAS + 2,
                    "motivo": f"la planilla supera las {LIMITE_DE_FILAS} filas",
                }
            ]
        )
    with transaccion(sesion, {}):
        #: El candado del edificio serializa dos subidas simultáneas de la misma planilla.
        if cargar_complejo(sesion, complejo_id, bloquear=True) is None:
            raise NoEncontrado()
        unidades = unidades_por_identificador(sesion, complejo_id)
        ya_importados = _cargos_ya_importados(sesion, complejo_id, periodo)
        errores: list[dict[str, object]] = []
        validadas: list[DatosCargoParticular] = []
        for fila in filas_crudas:
            resultado = _validar_fila(fila, periodo, unidades, ya_importados)
            if isinstance(resultado, str):
                errores.append({"fila": fila.numero_de_fila, "motivo": resultado})
            else:
                validadas.append(resultado)
        if errores:
            raise ImportacionInvalida(errores)
        if validadas:
            sesion.execute(
                text(
                    "INSERT INTO cargo_particular (administracion_id, complejo_id, unidad_id, "
                    "concepto, importe, periodo, motivo) VALUES (:admin, :complejo, "
                    ":unidad_id, :concepto, :importe, :periodo, :motivo)"
                ),
                [
                    {
                        "admin": identidad.administracion_id,
                        "complejo": complejo_id,
                        "unidad_id": entrada.unidad_id,
                        "concepto": entrada.concepto,
                        "importe": entrada.importe.a_texto(),
                        "periodo": entrada.periodo,
                        "motivo": entrada.motivo,
                    }
                    for entrada in validadas
                ],
            )
        registrar(
            sesion,
            identidad,
            EventoDelGasto.IMPORTAR_CARGOS_PARTICULARES,
            entidad="complejo",
            entidad_id=complejo_id,
            request_id=request_id,
            detalle={"complejo_id": str(complejo_id), "cantidad": len(validadas)},
        )
    return len(validadas)
