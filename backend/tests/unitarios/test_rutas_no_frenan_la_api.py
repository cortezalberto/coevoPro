"""Ninguna ruta frena a las demás: la base se usa de forma sincrónica, así que una ruta `async def`
corre en el hilo que atiende a todos y lo ocupa entero (una importación lo tuvo 14 segundos)."""

import importlib
import inspect
import pkgutil
from datetime import date
from types import SimpleNamespace
from unittest.mock import MagicMock
from uuid import uuid4

import pytest
from fastapi import APIRouter
from fastapi.routing import APIRoute

import proptech_api
from proptech_api import pagos
from proptech_core.acceso.dominio.identidad import Identidad
from proptech_core.pagos.aplicacion import comprobantes


def test_ninguna_ruta_de_la_api_es_async() -> None:
    rutas = [
        ruta
        for modulo in pkgutil.iter_modules(proptech_api.__path__)
        for valor in vars(importlib.import_module(f"proptech_api.{modulo.name}")).values()
        if isinstance(valor, APIRouter)
        for ruta in valor.routes
        if isinstance(ruta, APIRoute)
    ]
    assert len(rutas) > 50, "el barrido no encontró las rutas"
    asincronicas = {r.path for r in rutas if inspect.iscoroutinefunction(r.endpoint)}
    assert asincronicas == set()


def test_subir_un_comprobante_suelta_la_conexion_antes_de_esperar_a_la_ia(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    orden: list[str] = []
    sesion = MagicMock()
    sesion.commit.side_effect = lambda: orden.append("commit")
    monkeypatch.setattr(pagos, "_edificio_autorizado", lambda *_: orden.append("autorizar"))
    monkeypatch.setattr(
        comprobantes, "guardar_comprobante", lambda *_, **__: orden.append("leer y guardar")
    )
    pagos.subir_comprobante(
        uuid4(),
        SimpleNamespace(file=MagicMock()),  # type: ignore[arg-type]
        date(2026, 11, 18),
        None,
        20.0,
        Identidad(uuid4(), uuid4()),
        sesion,
    )
    assert orden == ["autorizar", "commit", "leer y guardar", "commit"]
