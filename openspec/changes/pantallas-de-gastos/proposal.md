# `pantallas-de-gastos` (6c, C-30)

- **Gobernanza**: MEDIUM.
- **Quién**: estaba asignado a Juan Cruz (D-144). Alberto pidió el 25/12/2026 que lo construya Claude.
- **Estado**: maquetas y consulta de notas de crédito aprobadas por Alberto el 25/12/2026.

## Why

La API de gastos y cargos existe desde el cambio 6, pero sin pantallas: hoy un administrador no puede cargar ni aprobar un
gasto desde la web (D-140, HU-A3 y HU-A3b).

## What Changes

- Pantalla **Gastos** por período: cargar, editar y aprobar, con sus cuatro estados (D-075), el freno por factura repetida
  y el aviso de receptor distinto (R12), la nota de crédito con su tope (R22) y los obligatorios que faltan (D-141).
- Pantalla **Cargos particulares** por período: cargar, editar, aprobar e importar desde Excel (R14). La importación entra
  porque D1 ya tiene resueltos sus límites (D-168).
- Pantalla **Proveedores**: agregar, editar, desactivar y reactivar.
- **Categorías**: marcar una categoría como gasto obligatorio todos los meses. **Edificio**: cargar su CUIT. Las dos
  necesitan ampliar un `PATCH` existente, como prevé la ficha 6c.
- Leer pide `ver_configuracion_del_edificio`; cargar, editar y aprobar gastos, cargos y proveedores,
  `cargar_gastos_y_preparar_liquidacion`. No hay permisos nuevos.

## No entra

QR, lectura por IA y R23 (cambio 14), escribir en el libro ni tocar la liquidación.

## Decidido el 25/12/2026

La API no tiene una ruta que liste las notas de crédito de un gasto, y la ficha 6c no permite más backend que los dos
`PATCH`. Tal como está, la pantalla deja cargar una nota pero después no puede mostrarla. Alberto aprobó las
maquetas y sumar `GET /api/complejos/{id}/notas-de-credito`, de sólo lectura (D-170).

## Knowledge Base Impact

`03`, `06`, `09` (quién construye el 6c), `12` (ficha 6c), `17`, `18` y `CHANGES.md`.
