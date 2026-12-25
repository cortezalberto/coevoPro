"""Lo que el 6c `pantallas-de-gastos` le suma a la API: listar las notas de crédito del edificio, y
editar el CUIT del edificio y la marca de gasto obligatorio de una categoría."""

from uuid import uuid4

import pytest

from ._api_edificios import ApiEdificio
from .test_notas_de_credito import _crear_categoria_y_grupo, _crear_factura, _nota

pytestmark = pytest.mark.integracion

_CUIT = "20123456786"


def test_lista_las_notas_de_todos_los_gastos_del_edificio(api_edificio: ApiEdificio) -> None:
    api = api_edificio
    factura = _crear_factura(api, *_crear_categoria_y_grupo(api))
    api.como("editar")
    ids = [
        api.cliente.post("/api/notas-de-credito", json=_nota(factura, importe)).json()["id"]
        for importe in ("10.00", "20.50")
    ]
    respuesta = api.cliente.get(api.ruta("/notas-de-credito"))
    assert respuesta.status_code == 200, respuesta.text
    propias = {n["id"]: n for n in respuesta.json() if n["gasto_id"] == factura}
    assert {i: propias[i]["importe"] for i in ids} == {ids[0]: "10.00", ids[1]: "20.50"}
    assert propias[ids[0]] == api.cliente.get(f"/api/notas-de-credito/{ids[0]}").json()


def test_las_notas_piden_el_mismo_permiso_que_los_gastos(api_edificio: ApiEdificio) -> None:
    api = api_edificio
    api.como("vecino")
    assert api.cliente.get(api.ruta("/notas-de-credito")).status_code == 403
    api.como("super_admin")
    assert api.cliente.get(f"/api/complejos/{uuid4()}/notas-de-credito").status_code == 404


def test_el_cuit_del_edificio_se_carga_se_ve_en_el_resumen_y_se_quita(
    api_edificio: ApiEdificio,
) -> None:
    api = api_edificio
    api.como("super_admin")

    def cuit() -> str | None:
        valor: str | None = api.cliente.get(api.ruta("/resumen")).json()["cuit"]
        return valor

    assert api.cliente.patch(api.ruta(), json={"cuit": _CUIT}).status_code == 200
    assert cuit() == _CUIT
    # Editar otro dato no lo toca.
    assert api.cliente.patch(api.ruta(), json={"calle_y_numero": "San Martín 1"}).status_code == 200
    assert cuit() == _CUIT
    for malo in ("20123456780", "20-12345678-6", "123"):
        respuesta = api.cliente.patch(api.ruta(), json={"cuit": malo})
        assert respuesta.status_code == 422
        assert respuesta.json()["detail"][0]["loc"] == ["body", "cuit"]
        assert malo not in respuesta.text
    assert cuit() == _CUIT
    assert api.cliente.patch(api.ruta(), json={"cuit": ""}).status_code == 200
    assert cuit() is None
    detalles = api.filas(
        "SELECT detalle->'campos' FROM auditoria WHERE accion='editar_edificio' "
        "AND entidad_id=%s AND detalle->'campos' ? 'cuit'",
        (api.edificio,),
    )
    assert len(detalles) == 2


def test_la_categoria_obligatoria_se_marca_y_aparece_como_faltante(
    api_edificio: ApiEdificio,
) -> None:
    api = api_edificio
    categoria, _ = _crear_categoria_y_grupo(api)

    def leida() -> bool:
        lista = api.cliente.get(api.ruta("/categorias")).json()
        return bool(next(c for c in lista if c["id"] == categoria)["obligatorio_mensual"])

    def falta() -> bool:
        ruta = api.ruta("/periodos/2026-10-01/obligatorios-faltantes")
        return categoria in {f["id"] for f in api.cliente.get(ruta).json()["faltantes"]}

    assert (leida(), falta()) == (False, False)
    ruta = f"/api/categorias/{categoria}"
    assert api.cliente.patch(ruta, json={"obligatorio_mensual": True}).status_code == 200
    assert (leida(), falta()) == (True, True)
    # Renombrar no la desmarca.
    assert api.cliente.patch(ruta, json={"nombre": f"Otra {uuid4().hex[:8]}"}).status_code == 200
    assert leida()
    assert api.cliente.patch(ruta, json={"obligatorio_mensual": "si"}).status_code == 422
    api.como("vecino")
    assert api.cliente.patch(ruta, json={"obligatorio_mensual": False}).status_code == 403


def test_lo_opcional_de_un_gasto_se_puede_quitar_y_lo_obligatorio_no(
    api_edificio: ApiEdificio,
) -> None:
    api = api_edificio
    factura = _crear_factura(api, *_crear_categoria_y_grupo(api))
    api.como("editar")
    ruta = f"/api/gastos/{factura}"
    campos = ("cuit_emisor", "punto_de_venta", "tipo_de_comprobante", "numero_de_comprobante")
    # Una factura a medias no existe: o están los cuatro datos o ninguno.
    assert api.cliente.patch(ruta, json={campos[0]: None}).status_code == 422
    respuesta = api.cliente.patch(ruta, json=dict.fromkeys(campos))
    assert respuesta.status_code == 200, respuesta.text
    leido = api.cliente.get(ruta).json()
    assert [leido[c] for c in campos] == [None] * 4
    for campo in ("concepto", "importe", "categoria_id", "periodo"):
        assert api.cliente.patch(ruta, json={campo: None}).status_code == 422


def test_la_nota_que_supera_el_tope_dice_cuanto_queda(api_edificio: ApiEdificio) -> None:
    api = api_edificio
    factura = _crear_factura(api, *_crear_categoria_y_grupo(api), importe="100.00")
    api.como("editar")
    assert (
        api.cliente.post("/api/notas-de-credito", json=_nota(factura, "30.00")).status_code == 201
    )
    respuesta = api.cliente.post("/api/notas-de-credito", json=_nota(factura, "70.01"))
    assert respuesta.status_code == 422
    [error] = respuesta.json()["detail"]
    assert (error["type"], error["identificadores"]) == ("supera_lo_que_queda", ["70.00"])


def test_los_cargos_aprobados_traen_el_total_del_mes(api_edificio: ApiEdificio) -> None:
    api = api_edificio
    api.como("editar")
    unidades = [u["id"] for u in api.cliente.get(api.ruta("/unidades")).json()["unidades"]]
    for posicion, importe in enumerate(("10.10", "20.25")):
        alta = api.cliente.post(
            api.ruta("/cargos-particulares"),
            json={
                "unidad_id": unidades[posicion % len(unidades)],
                "concepto": "Uso del SUM",
                "importe": importe,
                "periodo": "2031-05-01",
                "motivo": "reserva",
            },
        )
        assert alta.status_code == 201, alta.text
        ruta = f"/api/cargos-particulares/{alta.json()['id']}/aprobar"
        assert api.cliente.post(ruta).status_code == 200
    leido = api.cliente.get(api.ruta("/periodos/2031-05-01/cargos-aprobados")).json()
    assert leido["total"] == "30.35"
