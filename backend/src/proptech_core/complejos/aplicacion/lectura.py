"""Lectura mínima de `complejo`/`unidad` (D7, cambio 2a).

Nace acá, con lo mínimo que el candado necesita para cargar el recurso
dentro de la sesión ya filtrada por RLS (D5): `None` si no existe o es de
otra administración (RLS ya lo filtró). El resto del dominio de complejos
(crearlos, editarlos, D6) es del cambio 3; este módulo nunca importa
`acceso` (D-021, frontera verificada en `test_fronteras_de_modulos.py`).
"""

from collections import Counter, defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date
from typing import Any
from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session

from proptech_core.compartido.coeficientes import Coeficiente, informar_coeficientes
from proptech_core.compartido.reparto import clave_de_orden_natural
from proptech_core.complejos.aplicacion.errores import NoEncontrado


@dataclass(frozen=True)
class ComplejoLeido:
    id: UUID
    administracion_id: UUID
    nombre: str
    #: Nullable desde `0025` (D2): derivada del nombre de Georef, nunca una
    #: entrada; un edificio migrado sin ubicación completa la tiene en `None`.
    localidad: str | None
    estado_migracion: str
    provincia_id: str | None
    departamento_id: str | None
    localidad_id: str | None
    calle_y_numero: str | None
    #: Nullable desde `0026` (D3): `None` es "sin completar", nunca un dato
    #: inventado — ni un edificio nuevo ni uno migrado calculan este valor.
    pisos: int | None
    subsuelos: int | None
    #: Nullable desde la migración del documento del edificio (gastos-y-cargos,
    #: tarea 3.10): ningún edificio existente lo tiene cargado; sin valor, no
    #: hay nada contra qué comparar el documento del receptor de una factura
    #: (el aviso de R12 simplemente no se muestra, nunca bloquea).
    cuit: str | None


@dataclass(frozen=True)
class UnidadLeida:
    id: UUID
    administracion_id: UUID
    complejo_id: UUID
    identificador: str
    tipo: str
    piso: str
    coeficiente: str
    superficie_m2: str


_COLUMNAS_COMPLEJO = (
    "id, administracion_id, nombre, localidad, estado_migracion, "
    "provincia_id, departamento_id, localidad_id, calle_y_numero, pisos, subsuelos, cuit"
)


def cargar_complejo(
    sesion: Session, complejo_id: UUID, *, bloquear: bool = False
) -> ComplejoLeido | None:
    """`bloquear=True` toma `FOR UPDATE` sobre la fila (E8 de la importación): quien lo pide
    serializa con "sin saldos previos", con otra importación y con la confirmación, y lee el estado
    de migración ya con el candado puesto."""
    bloqueo = " FOR UPDATE" if bloquear else ""
    fila = sesion.execute(
        text(f"SELECT {_COLUMNAS_COMPLEJO} FROM complejo WHERE id = :id{bloqueo}"),  # noqa: S608
        {"id": str(complejo_id)},
    ).first()
    if fila is None:
        return None
    return ComplejoLeido(**dict(fila._mapping))


def listar_complejos(sesion: Session) -> list[ComplejoLeido]:
    return [
        ComplejoLeido(**dict(fila))
        for fila in sesion.execute(
            text(f"SELECT {_COLUMNAS_COMPLEJO} FROM complejo ORDER BY nombre, id")  # noqa: S608
        ).mappings()
    ]


def cargar_unidad(sesion: Session, unidad_id: UUID) -> UnidadLeida | None:
    fila = sesion.execute(
        text(
            "SELECT id, administracion_id, complejo_id, identificador, tipo, piso, "
            "coeficiente::text, superficie_m2::text FROM unidad WHERE id = :id"
        ),
        {"id": str(unidad_id)},
    ).first()
    if fila is None:
        return None
    return UnidadLeida(
        id=fila.id,
        administracion_id=fila.administracion_id,
        complejo_id=fila.complejo_id,
        identificador=fila.identificador,
        tipo=fila.tipo,
        piso=fila.piso,
        coeficiente=fila.coeficiente,
        superficie_m2=fila.superficie_m2,
    )


def identificadores_de_unidades(sesion: Session, unidad_ids: Sequence[UUID]) -> dict[UUID, str]:
    """El identificador (`1A`) de cada unidad pedida, en una consulta. Para `pagos`, que lista las
    partes de un pago sin escribir SQL sobre `unidad` (frontera vigilada por
    `test_fronteras_de_modulos.py`). Una unidad de otra administración no aparece (RLS)."""
    if not unidad_ids:
        return {}
    filas = sesion.execute(
        text("SELECT id, identificador FROM unidad WHERE id = ANY(CAST(:ids AS uuid[]))"),
        {"ids": [str(u) for u in unidad_ids]},
    )
    return {UUID(str(fila.id)): str(fila.identificador) for fila in filas}


def listar_unidades_para_informar(
    sesion: Session, complejo_id: UUID, unidades: frozenset[UUID] | None
) -> list[dict[str, str]]:
    """Las unidades del edificio para elegir en un pago, en orden natural. `unidades=None`: todas;
    si no, sólo esas (las del vecino). Para `pagos`, que no escribe SQL sobre `unidad`."""
    filas = sesion.execute(
        text("SELECT id, identificador FROM unidad WHERE complejo_id = :c"), {"c": complejo_id}
    ).all()
    elegidas = [
        (UUID(str(f.id)), str(f.identificador))
        for f in filas
        if unidades is None or UUID(str(f.id)) in unidades
    ]
    elegidas.sort(key=lambda u: clave_de_orden_natural(u[1], u[0]))
    return [{"unidad_id": str(i), "identificador": nombre} for i, nombre in elegidas]


def unidades_por_identificador(sesion: Session, complejo_id: UUID) -> dict[str, UUID]:
    """El id de cada unidad del edificio por su identificador, en una sola consulta. Para `gastos`
    (importación de cargos particulares): la planilla trae el identificador, no el UUID, y `gastos`
    no escribe SQL sobre `unidad` (frontera vigilada por `test_fronteras_de_modulos.py`)."""
    filas = sesion.execute(
        text("SELECT id, identificador FROM unidad WHERE complejo_id = :complejo"),
        {"complejo": str(complejo_id)},
    )
    return {str(fila.identificador): UUID(str(fila.id)) for fila in filas}


def cargar_grupo(sesion: Session, grupo_id: UUID) -> dict[str, Any] | None:
    #: `activo` sumado para `gastos` (tarea 3.4): un gasto no puede cargarse
    #: contra un grupo desactivado. Aditivo: los callers existentes sólo
    #: leían `id`/`complejo_id` de este dict.
    fila = (
        sesion.execute(
            text("SELECT id, complejo_id, activo FROM grupo_de_reparto WHERE id=:id"),
            {"id": grupo_id},
        )
        .mappings()
        .first()
    )
    return None if fila is None else dict(fila)


def cargar_categoria(sesion: Session, categoria_id: UUID) -> dict[str, Any] | None:
    fila = (
        sesion.execute(
            text("SELECT id, complejo_id FROM categoria_de_gasto WHERE id=:id"),
            {"id": categoria_id},
        )
        .mappings()
        .first()
    )
    return None if fila is None else dict(fila)


def listar_categorias_obligatorias(sesion: Session, complejo_id: UUID) -> list[dict[str, Any]]:
    """Puerto para `gastos` (bloque 6, D7/D-141): sólo lectura, nunca bloquea
    nada — `gastos` no escribe SQL directo sobre `categoria_de_gasto` (la
    frontera de módulos no se toca, mismo patrón que `cargar_grupo`)."""
    return [
        dict(f)
        for f in sesion.execute(
            text(
                "SELECT id, nombre FROM categoria_de_gasto "
                "WHERE complejo_id=:id AND activa AND obligatorio_mensual "
                "ORDER BY orden"
            ),
            {"id": complejo_id},
        ).mappings()
    ]


_COLUMNAS_CONFIGURACION = (
    "SELECT id, complejo_id, vigente_desde, tasa_mensual::text, dias_de_gracia, "
    "forma_de_calculo, porcentaje_fondo::text, dia_de_vencimiento, modalidad_de_vencimiento, "
    "dia_segundo_vencimiento, recargo_segundo_vencimiento::text, "
    "umbral_saldo_chico::text, autor_id, creada_en "
    "FROM configuracion_versionada WHERE complejo_id=:id "
)


def listar_versiones(sesion: Session, complejo_id: UUID) -> list[dict[str, Any]]:
    """`autor_nombre` (D5, tarea 2.2): `JOIN persona` por la FK compuesta
    que ya existe (`fk_configuracion_autor`), dentro de la misma sesión con
    tenant — nunca sólo `autor_id = p.id`, para no depender del filtro de
    RLS para aislar la fila correcta de `persona`."""
    if cargar_complejo(sesion, complejo_id) is None:
        raise NoEncontrado()
    return [
        dict(f)
        for f in sesion.execute(
            text(
                "SELECT cv.id, cv.complejo_id, cv.vigente_desde, cv.tasa_mensual::text, "
                "cv.dias_de_gracia, cv.forma_de_calculo, cv.porcentaje_fondo::text, "
                "cv.dia_de_vencimiento, cv.modalidad_de_vencimiento, "
                "cv.dia_segundo_vencimiento, cv.recargo_segundo_vencimiento::text, "
                "cv.umbral_saldo_chico::text, cv.autor_id, cv.creada_en, p.nombre AS autor_nombre "
                "FROM configuracion_versionada cv "
                "JOIN persona p ON p.id = cv.autor_id "
                "AND p.administracion_id = cv.administracion_id "
                "WHERE cv.complejo_id=:id ORDER BY cv.vigente_desde"
            ),
            {"id": complejo_id},
        ).mappings()
    ]


def configuracion_vigente(sesion: Session, complejo_id: UUID, fecha: date) -> dict[str, Any] | None:
    if cargar_complejo(sesion, complejo_id) is None:
        raise NoEncontrado()
    fila = (
        sesion.execute(
            text(
                _COLUMNAS_CONFIGURACION
                + "AND vigente_desde<=:fecha ORDER BY vigente_desde DESC LIMIT 1"
            ),
            {"id": complejo_id, "fecha": fecha},
        )
        .mappings()
        .first()
    )
    return None if fila is None else dict(fila)


def resumen_edificio(sesion: Session, complejo_id: UUID, hoy: date) -> dict[str, Any]:
    """D5 (tarea 2.1): la puesta a punto de un edificio. El cálculo es el de
    `resumenes_de_edificios`, para que la lista y la pantalla nunca difieran."""
    resumen = resumenes_de_edificios(sesion, [complejo_id], hoy).get(complejo_id)
    if resumen is None:
        raise NoEncontrado()
    return resumen


def resumenes_de_edificios(
    sesion: Session, complejo_ids: Sequence[UUID], hoy: date
) -> dict[UUID, dict[str, Any]]:
    """El resumen de cada edificio pedido, con la misma cantidad de consultas
    para uno que para toda la cartera ("Mis edificios", D-169). Un edificio que
    no existe o es de otra administración no aparece (RLS).

    `ubicacion` agregado en D3 (tarea 3.8). Nunca llama a
    `unidades`/`grupos`/`categorias` (evitaría el ciclo: esos módulos ya
    importan de acá) — consulta directo, como el resto de este archivo.

    Los siete pasos (criterio de `edificios-y-unidades` > "Resumen y puesta
    a punto del edificio"): `ubicacion`, `unidades`, `coeficientes`,
    `grupos`, `categorias`, `intereses_y_vencimiento` y `saldos_previos`.
    """
    if not complejo_ids:
        return {}
    ids = {"ids": [str(c) for c in complejo_ids]}
    complejos = [
        ComplejoLeido(**dict(fila))
        for fila in sesion.execute(
            text(
                f"SELECT {_COLUMNAS_COMPLEJO} FROM complejo "  # noqa: S608
                "WHERE id = ANY(CAST(:ids AS uuid[]))"
            ),
            ids,
        ).mappings()
    ]

    coeficientes: defaultdict[UUID, list[Coeficiente]] = defaultdict(list)
    #: D3 (tarea 3.8): cuántas unidades de cada edificio no tienen piso.
    sin_piso: Counter[UUID] = Counter()
    for unidad in sesion.execute(
        text(
            "SELECT complejo_id, coeficiente::text AS coeficiente, piso IS NULL AS sin_piso "
            "FROM unidad WHERE complejo_id = ANY(CAST(:ids AS uuid[]))"
        ),
        ids,
    ):
        coeficientes[unidad.complejo_id].append(Coeficiente(unidad.coeficiente))
        sin_piso[unidad.complejo_id] += int(unidad.sin_piso)

    #: D7 (tarea 4.5): un grupo parcial DESACTIVADO no exige miembros — el
    #: paso "grupos" sólo mira los activos (escenario "Un grupo desactivado
    #: no reclama unidades").
    grupos_incompletos: set[UUID] = set()
    for grupo in sesion.execute(
        text(
            "SELECT g.complejo_id, g.modo_de_coeficientes, count(gu.unidad_id) AS miembros, "
            "array_agg(gu.coeficiente::text) AS coeficientes "
            "FROM grupo_de_reparto g LEFT JOIN grupo_unidad gu ON gu.grupo_id = g.id "
            "WHERE g.complejo_id = ANY(CAST(:ids AS uuid[])) AND NOT g.es_generales AND g.activo "
            "GROUP BY g.id, g.complejo_id, g.modo_de_coeficientes"
        ),
        ids,
    ):
        if grupo.miembros == 0 or (
            grupo.modo_de_coeficientes == "propios"
            and informar_coeficientes(Coeficiente(c) for c in grupo.coeficientes)["estado"]
            == "fuera_de_tolerancia"
        ):
            grupos_incompletos.add(grupo.complejo_id)

    con_categorias = set(
        sesion.execute(
            text(
                "SELECT DISTINCT complejo_id FROM categoria_de_gasto "
                "WHERE complejo_id = ANY(CAST(:ids AS uuid[])) AND activa"
            ),
            ids,
        ).scalars()
    )
    con_configuracion = set(
        sesion.execute(
            text(
                "SELECT DISTINCT complejo_id FROM configuracion_versionada "
                "WHERE complejo_id = ANY(CAST(:ids AS uuid[])) AND vigente_desde <= :hoy"
            ),
            {**ids, "hoy": hoy},
        ).scalars()
    )

    return {
        complejo.id: _armar_resumen(
            complejo,
            coeficientes=coeficientes[complejo.id],
            unidades_sin_piso_completo=sin_piso[complejo.id],
            grupos_completos=complejo.id not in grupos_incompletos,
            tiene_categorias=complejo.id in con_categorias,
            tiene_configuracion=complejo.id in con_configuracion,
        )
        for complejo in complejos
    }


def _armar_resumen(
    complejo: ComplejoLeido,
    *,
    coeficientes: Sequence[Coeficiente],
    unidades_sin_piso_completo: int,
    grupos_completos: bool,
    tiene_categorias: bool,
    tiene_configuracion: bool,
) -> dict[str, Any]:
    cantidad_unidades = len(coeficientes)
    informe = informar_coeficientes(coeficientes)
    ubicacion_completa = (
        complejo.provincia_id is not None
        and complejo.departamento_id is not None
        and complejo.localidad_id is not None
        and complejo.pisos is not None
        and complejo.subsuelos is not None
    )

    pasos = {
        "ubicacion": (
            "hecho" if ubicacion_completa and unidades_sin_piso_completo == 0 else "falta"
        ),
        "unidades": "hecho" if cantidad_unidades > 0 else "falta",
        "coeficientes": (
            "hecho"
            if cantidad_unidades > 0 and informe["estado"] in ("ok", "advertencia")
            else "falta"
        ),
        "grupos": "hecho" if grupos_completos else "falta",
        "categorias": "hecho" if tiene_categorias else "falta",
        "intereses_y_vencimiento": "hecho" if tiene_configuracion else "falta",
        "saldos_previos": "hecho" if complejo.estado_migracion != "pendiente" else "falta",
    }

    return {
        "nombre": complejo.nombre,
        "localidad": complejo.localidad,
        "provincia_id": complejo.provincia_id,
        "departamento_id": complejo.departamento_id,
        "localidad_id": complejo.localidad_id,
        "calle_y_numero": complejo.calle_y_numero,
        "pisos": complejo.pisos,
        "subsuelos": complejo.subsuelos,
        "cuit": complejo.cuit,
        "cantidad_unidades": cantidad_unidades,
        "unidades_sin_piso_completo": unidades_sin_piso_completo,
        "estado_migracion": complejo.estado_migracion,
        "informe": informe,
        "pasos": pasos,
        "listo_para_liquidar": all(paso == "hecho" for paso in pasos.values()),
    }
