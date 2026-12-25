# Referencia de la API

Qué rutas expone hoy la API, quién puede usarlas y qué responden. Está tomada del código de
`backend/src/proptech_api/`: si una ruta cambia, este archivo **se reescribe** en el mismo cambio. Lo que
todavía no existe (extracto, condonación, libre deuda, portal, avisos) no figura acá; su plan está en
[12_fichas_de_changes.md](12_fichas_de_changes.md).

Los permisos de cada acción por perfil están en [03_actores_y_roles.md](03_actores_y_roles.md); las reglas
que aplica cada operación, en [05_reglas_de_negocio.md](05_reglas_de_negocio.md).

## Lo que vale para todas

- **Prefijo**: todas empiezan con `/api`. Caddy publica **una sola**, `/api/salud`; el resto lo llama el
  servidor de Next por la red interna, así el navegador nunca ve el token (D-036).
- **Identidad**: `Authorization: Bearer <token de sesión de Clerk>`. La persona sale del token, nunca del
  cuerpo.
- **Administración**: si la persona pertenece a más de una, el encabezado `X-Proptech-Administracion` elige
  cuál. Ese valor sólo elige entre las propias: no da acceso.
- **Seguimiento**: la API acepta un `X-Request-ID` (un UUID) y lo devuelve siempre; el mismo número aparece en
  los logs de la web, la API y el worker. Lo que mande un cliente de afuera se pierde: Caddy lo reemplaza.
- **Montos y coeficientes**: viajan como **texto** decimal (`"43350.50"`), nunca como número JSON (R07, D-046).
- **Período**: es el primer día del mes, `AAAA-MM-01`.
- **Campos de más**: un campo que el pedido no define es un 422. La administración y el edificio nunca se
  aceptan en el cuerpo.

### Respuestas de error

| Código | Cuándo | Cuerpo |
|---|---|---|
| 401 | Falta el token, está vencido o no es válido; o la persona tiene acceso en varias administraciones y no eligió una suya | `{"detail": …}` |
| 403 | La persona no tiene acceso (`sin_acceso`) o le falta el permiso (`sin_permiso`) | `{"detail": {"codigo", "detalle", "permiso_faltante"}}` |
| 404 | El recurso no existe **o está fuera del alcance**: la respuesta es idéntica, para no revelar cuál de las dos es (L-017) | `{"detail": "no encontrado"}` |
| 409 | Conflicto con el estado actual (un repetido, un estado que no admite la acción) | `{"detail": "conflicto", "campo": …}`, y según la ruta `motivo` o `importacion_id` |
| 422 | El pedido no es válido. Nunca repite el valor recibido | `{"detail": [{"loc", "msg", "type"}]}` |
| 410 | El enlace de descarga venció | `{"detail": "enlace_vencido"}` |
| 500 | Falla interna | `{"error": "interno", "request_id": …}` |
| 503 | Una dependencia no responde, la cola no está disponible o falta configurar los enlaces | `{"detail": …}` |

La identidad se controla primero (401), después el alcance (404) y después el permiso (403). El contenido del
pedido depende de la ruta: en la emisión, la anulación, los cargos cobrados de menos y los pagos se valida a
mano **después** del permiso; en las rutas con un cuerpo tipado lo valida FastAPI al entrar, así que un cuerpo
inválido puede dar 422 antes que 404 o 403.

### Qué dice cada conflicto

El 409 nombra en `campo` lo que choca. Sólo liquidaciones y pagos agregan un `motivo`.

| `campo` | `motivo` | Dónde | Cuándo |
|---|---|---|---|
| `rol`, `vinculo` | | Personal y vecinos | La persona ya tiene esa asignación |
| `super_admin` | | Quitar una asignación | Es el último super admin |
| `vigente_desde` | | Versión de configuración | Ya hay una versión con esa fecha |
| `identificador` | | Unidades | Ya hay una unidad con ese identificador |
| `clave`, `nombre` | | Grupos (`clave`) y categorías (las dos) | Ya existe en el edificio |
| `unidades` | | Unidades de un grupo | Una unidad está repetida |
| `cuit` | | Proveedores | Ya hay un proveedor con ese CUIT |
| `factura` | | Gastos y notas de crédito | La factura ya está cargada |
| `estado_migracion` | | Importación, sin saldos previos y ajuste | El edificio no está en el estado que pide la acción |
| `archivo` | | Subir la plantilla | El mismo archivo ya se importó. Trae `importacion_id` |
| `importacion_id` | | Aceptar diferencias y confirmar | Hay una importación más nueva |
| `aceptacion` | | Aceptar diferencias | Ya estaban aceptadas |
| `diferencias` | | Aceptar diferencias; confirmar | No hay ninguna para aceptar; hay y nadie las aceptó |
| `saldos` | | Confirmar | La importación no trae saldos |
| `operacion_id` | | Correcciones, ajustes y cargos cobrados de menos | Esa operación ya se usó con otros datos |
| `movimiento_id`, `obligacion_id` | | Correcciones | Ya está corregido o es de una emisión anulada; tampoco se corrige una reversión de pago |
| `periodo` | `periodo_emitido` | Preliquidación y emisión | El período ya está emitido |
| `periodo` | `periodo_anterior_sin_emitir` | Preliquidación y emisión | Falta emitir el anterior |
| `periodo` | `periodo_siguiente_emitido` | Anulación | Primero se anula el siguiente |
| `configuracion` | `configuracion_sin_definir` | Preliquidación y emisión | No hay configuración vigente para el período |
| `grupo` | `grupo_sin_base_de_reparto` | Preliquidación y emisión | Un grupo no tiene cómo repartir |
| `huella` | `preliquidacion_cambio` | Emisión | Cambió algo desde la revisión |
| `alertas_aceptadas` | `alertas_distintas` | Emisión | Las alertas aceptadas no son las vigentes |
| `emision_id` | `emision_id_repetido` | Emisión | Ese id ya se usó con otro pedido |
| `estado` | `ya_distribuida`, `anulada` | Distribución y anulación | La liquidación ya no está sólo emitida |
| `documento` | `no_generado` | Enlace del PDF | El PDF todavía no está listo |
| `numero_de_operacion` | `repetido` | Informar un pago | Ese número ya se informó |
| `pago` | `estado` | Resolver un pago | El pago no está en el estado que pide la acción |

### Los controles antes de emitir

La preliquidación los devuelve en `controles`. Con uno **duro** no se puede emitir: la emisión responde 422 con
`{"detail": "control_duro", "controles": [...]}`.

| Código | Nivel |
|---|---|
| `saldos_iniciales_sin_validar` | Duro |
| `coeficientes_fuera_de_tolerancia` | Duro |
| `bloque_negativo` | Duro |
| `doble_vencimiento_sin_regla` | Duro |
| `gastos_en_revision` | Bloqueante: se emite si alguien con permiso lo acepta |
| `gastos_sin_ia` | Advertencia |
| `gasto_mensual_obligatorio_faltante` | Advertencia |
| `pagos_sin_confirmar` | Advertencia |

## Públicas

Son tres, y no piden sesión. Desde afuera Caddy sólo publica `/api/salud`: a las dos descargas se llega por las
rutas de la web `/documentos/descarga` y `/comprobantes/descarga`, que las piden a la API.

| Ruta | Para qué |
|---|---|
| `GET /api/salud`, `HEAD /api/salud` | Dice si la base y la cola responden |
| `GET /api/documentos/descarga` | Baja el PDF de una expensa. El `token` firmado de la consulta es la autorización |
| `GET /api/comprobantes/descarga` | Baja un comprobante de pago, también con `token` firmado |

Las dos descargas responden 410 con el enlace vencido, 403 con el token alterado o de otro tipo y 503 si
falta `PROPTECH_CLAVE_DE_ENLACES`. La administración sale del token ya verificado.

## Sesión, invitaciones y personal

| Ruta | Permiso | Qué hace |
|---|---|---|
| `GET /api/sesion` | Sólo el token | Quién es la persona y en qué administraciones está |
| `POST /api/sesion/ingreso` | Identidad con acceso | Registra el ingreso en la auditoría |
| `POST /api/invitaciones/aceptar` | Sólo el token | Acepta una invitación (`token`) y crea la asignación |
| `POST /api/personal/invitaciones` | `invitar_usuarios_y_asignar_edificios` | Invita personal: `nombre`, `email`, `rol` (administrador, contador, auxiliar o consejo), `alcance` (principal o edificio) y `complejo_id` |
| `POST /api/unidades/{unidad_id}/vecinos` | `invitar_usuarios_y_asignar_edificios` | Invita a un vecino: `nombre`, `email`, `vinculo` (propietario o inquilino) |
| `GET /api/personal` | `ver_personal` | Lista el personal. El administrador principal ve sólo a quienes están por debajo de él |
| `POST /api/invitaciones/{invitacion_id}/revocar` | `invitar_usuarios_y_asignar_edificios` | Revoca una invitación y encola su revocación en Clerk |
| `DELETE /api/asignaciones/{asignacion_id}` | `invitar_usuarios_y_asignar_edificios` | Quita una asignación |
| `POST /api/complejos/{complejo_id}/asignaciones` | `invitar_usuarios_y_asignar_edificios` | Asigna un edificio a una persona que ya existe: `persona_id`, `rol` |

## Ubicaciones

Leen el catálogo de `config/georef/`. Piden identidad, sin permiso propio.

| Ruta | Qué devuelve |
|---|---|
| `GET /api/georef/provincias` | Las provincias |
| `GET /api/georef/provincias/{provincia_id}/departamentos` | Los departamentos de una provincia |
| `GET /api/georef/departamentos/{departamento_id}/localidades` | Las localidades de un departamento |

## Edificios, unidades y configuración

La lectura pide `ver_configuracion_del_edificio` y la escritura, `configurar_padron`, salvo donde se indica.

| Ruta | Permiso | Qué hace |
|---|---|---|
| `GET /api/complejos` | Tener alguna asignación | Los edificios que la persona alcanza |
| `POST /api/complejos` | `crear_edificio` | Da de alta un edificio: `nombre`, `provincia_id`, `departamento_id`, `localidad_id`, `calle_y_numero`, `pisos` (1 a 60), `subsuelos` (0 a 5) y, opcional, `configuracion_inicial` |
| `GET /api/complejos/{complejo_id}` | El alcance | Los datos del edificio |
| `PATCH /api/complejos/{complejo_id}` | `configurar_padron` | Edita los datos del edificio, incluido su `cuit` (vacío lo borra) |
| `GET /api/complejos/resumenes` | `ver_configuracion_del_edificio` en cada edificio | El mismo resumen de todos los edificios que la persona puede ver, en un solo pedido (D-169) |
| `GET /api/complejos/{complejo_id}/resumen` | `ver_configuracion_del_edificio` | El avance de la puesta en marcha |
| `POST /api/complejos/{complejo_id}/estado-de-migracion/sin-saldos-previos` | `confirmar_sin_saldos_previos` | Declara que el edificio no trae saldos previos |
| `GET /api/complejos/{complejo_id}/unidades` | Lectura | El padrón |
| `POST /api/complejos/{complejo_id}/unidades` | Escritura | Agrega una unidad |
| `GET /api/unidades/{unidad_id}` | El alcance | Una unidad |
| `PATCH /api/unidades/{unidad_id}` | Escritura | Edita `identificador`, `tipo`, `piso`, `coeficiente` o `superficie_m2` |
| `GET /api/complejos/{complejo_id}/grupos` | Lectura | Los grupos de reparto (`solo_activos`) |
| `POST /api/complejos/{complejo_id}/grupos` | Escritura | Crea un grupo, con su método y sus unidades |
| `PATCH /api/grupos/{grupo_id}` | Escritura | Edita `clave`, `nombre`, `metodo` (coeficiente, superficie o partes iguales) o `activo` |
| `PUT /api/grupos/{grupo_id}/unidades` | Escritura | Reemplaza las unidades del grupo y el modo de sus coeficientes (renormalizado o propios) |
| `GET /api/complejos/{complejo_id}/categorias` | Lectura | Las categorías de gasto (`solo_activas`) |
| `POST /api/complejos/{complejo_id}/categorias` | Escritura | Crea una categoría |
| `PATCH /api/categorias/{categoria_id}` | Escritura | Cambia el `nombre`, la activa y desactiva (`activa`) o marca si tiene que haber un gasto todos los meses (`obligatorio_mensual`) |
| `PUT /api/complejos/{complejo_id}/categorias/orden` | Escritura | Fija el orden completo de las categorías |
| `GET /api/complejos/{complejo_id}/configuracion` | Lectura | La configuración vigente, hoy o en `fecha` |
| `GET /api/complejos/{complejo_id}/configuracion/versiones` | Lectura | Todas las versiones |
| `POST /api/complejos/{complejo_id}/configuracion/versiones` | `crear_version_de_configuracion` | Crea una versión nueva con su `vigente_desde` |

## Importación desde Excel

| Ruta | Permiso | Qué hace |
|---|---|---|
| `GET /api/complejos/{complejo_id}/importaciones/plantilla` | `importar_padron_y_saldos` | Baja la plantilla `.xlsx` |
| `POST /api/complejos/{complejo_id}/importaciones` | `importar_padron_y_saldos` | Sube el `archivo` (multipart), con `fecha_de_migracion` si trae saldos. Un solo error impide cargar todo |
| `GET /api/complejos/{complejo_id}/importaciones/comparacion` | `importar_padron_y_saldos` | Compara, unidad por unidad, lo importado con el control |
| `POST /api/complejos/{complejo_id}/importaciones/aceptacion-de-diferencias` | `aceptar_diferencias_de_saldos` | Acepta las diferencias de una importación (`importacion_id`) |
| `POST /api/complejos/{complejo_id}/importaciones/confirmacion` | `confirmar_saldos_iniciales` | Escribe los saldos en el libro y cierra el importador. No se deshace |
| `POST /api/complejos/{complejo_id}/unidades/{unidad_id}/ajustes-de-saldo-inicial` | `ajustar_saldo_inicial` | Corrige un saldo inicial ya confirmado con una obligación nueva: `operacion_id`, `importe`, `componente`, `motivo` |

## Gastos, proveedores, notas de crédito y cargos particulares

La lectura pide `ver_configuracion_del_edificio` y la escritura, `cargar_gastos_y_preparar_liquidacion`.
Las usan las pantallas de Gastos, Cargos particulares y Proveedores (6c, D-170).

| Ruta | Qué hace |
|---|---|
| `GET /api/complejos/{complejo_id}/proveedores` | Los proveedores (`solo_activos`) |
| `POST /api/complejos/{complejo_id}/proveedores` | Crea un proveedor: `razon_social`, `cuit` |
| `PATCH /api/proveedores/{proveedor_id}` | Edita `razon_social` o `activo` |
| `GET /api/complejos/{complejo_id}/gastos` | Los gastos del edificio |
| `POST /api/complejos/{complejo_id}/gastos` | Carga un gasto. Puede devolver un `aviso` que no frena la carga |
| `GET /api/gastos/{gasto_id}` | Un gasto |
| `PATCH /api/gastos/{gasto_id}` | Edita un gasto. El proveedor, los datos de la factura y el receptor se borran con `null` |
| `POST /api/gastos/{gasto_id}/aprobar` | Aprueba un gasto |
| `GET /api/complejos/{complejo_id}/periodos/{periodo}/gastos-aprobados` | Los gastos aprobados del período |
| `GET /api/complejos/{complejo_id}/periodos/{periodo}/obligatorios-faltantes` | Las categorías obligatorias sin gasto en el período |
| `GET /api/complejos/{complejo_id}/notas-de-credito` | Las notas de crédito del edificio, cada una con su `gasto_id` |
| `POST /api/notas-de-credito` | Registra una nota de crédito sobre un gasto. Si supera lo que queda de la factura, el 422 `supera_lo_que_queda` trae ese monto en `identificadores`. Si su período ya se emitió, queda en el primero sin emitir (D-168) |
| `GET /api/notas-de-credito/{nota_id}` | Una nota de crédito |
| `GET /api/complejos/{complejo_id}/cargos-particulares` | Los cargos particulares del edificio |
| `POST /api/complejos/{complejo_id}/cargos-particulares` | Crea un cargo a una unidad: `unidad_id`, `concepto`, `importe`, `periodo`, `motivo` |
| `GET /api/cargos-particulares/{cargo_id}` | Un cargo particular |
| `PATCH /api/cargos-particulares/{cargo_id}` | Edita un cargo particular |
| `POST /api/cargos-particulares/{cargo_id}/aprobar` | Aprueba un cargo particular. Si su período ya se emitió, pasa al primero sin emitir (D-168) |
| `GET /api/complejos/{complejo_id}/periodos/{periodo}/cargos-aprobados` | Los cargos aprobados del período, por unidad, con el `total` |
| `POST /api/complejos/{complejo_id}/cargos-particulares/importar` | Importa cargos desde un Excel (`archivo`), con `periodo` en la consulta. Devuelve cuántos creó. 422 con el motivo de cada fila: más de 2 MB o de 2.000 filas, unidad inexistente, dato inválido o un cargo igual ya importado para ese período |

## Liquidación y PDF de la expensa

| Ruta | Permiso | Qué hace |
|---|---|---|
| `GET /api/complejos/{complejo_id}/periodos/{periodo}/preliquidacion` | `cargar_gastos_y_preparar_liquidacion` | Calcula la expensa de cada unidad **sin escribir nada**, con la lista de `controles` (R34) y la `huella` de lo revisado |
| `POST /api/complejos/{complejo_id}/periodos/{periodo}/emision` | `emitir_y_distribuir_liquidacion`; además `aceptar_alertas_bloqueantes` si acepta alguna | Emite exactamente lo revisado: `emision_id`, `huella`, `alertas_aceptadas` (puede ser vacía) y, opcional, `vencimiento` con `fecha` y `motivo`. Responde 201, o 200 si es el mismo pedido repetido |
| `GET /api/complejos/{complejo_id}/liquidaciones` | `ver_liquidaciones` | Las liquidaciones con su estado. El consejo ve sólo las distribuidas |
| `GET /api/complejos/{complejo_id}/liquidaciones/{liquidacion_id}` | `ver_liquidaciones` | Lo guardado al emitir |
| `POST /api/complejos/{complejo_id}/liquidaciones/{liquidacion_id}/distribucion` | `emitir_y_distribuir_liquidacion` | La marca como distribuida. Desde ahí no se puede anular |
| `POST /api/complejos/{complejo_id}/liquidaciones/{liquidacion_id}/anulacion` | `anular_liquidacion` | La anula con `motivo`. Da 409 si está distribuida, ya anulada o con un período posterior emitido |
| `POST /api/complejos/{complejo_id}/unidades/{unidad_id}/cargos-cobrados-de-menos` | `corregir_movimiento` | Registra lo que se cobró de menos: `operacion_id`, `obligacion_origen_id`, `importe`, `componente`, `motivo` |
| `GET /api/complejos/{complejo_id}/liquidaciones/{liquidacion_id}/documentos` | `ver_liquidaciones` | El estado del PDF de cada unidad y variante |
| `POST /api/complejos/{complejo_id}/liquidaciones/{liquidacion_id}/documentos/reproceso` | `emitir_y_distribuir_liquidacion` | Vuelve a encolar los PDF pendientes o fallidos (202) |
| `POST /api/complejos/{complejo_id}/documentos/{documento_id}/enlace` | Según el vínculo (D-106) | Un enlace firmado de 15 minutos para una `variante`: `completa` o `sin_extraordinaria`. El inquilino sólo obtiene la segunda |

## Correcciones en la cuenta corriente

| Ruta | Permiso | Qué hace |
|---|---|---|
| `POST /api/complejos/{complejo_id}/correcciones` | `corregir_movimiento` | Corrige sin editar (R08). `forma` es `contra_asiento` (con `movimiento_id`) o `credito` (con `obligacion_id` e `importe`); siempre con `operacion_id` y `motivo` |

## Pagos

"Informar o confirmar" quiere decir que alcanza con `informar_pago` o `confirmar_pago_informado`. El vecino
informa y ve sólo lo de sus unidades; quien confirma, todo el edificio.

| Ruta | Permiso | Qué hace |
|---|---|---|
| `POST /api/complejos/{complejo_id}/pagos/lectura` | Informar o confirmar | Guarda el comprobante (`archivo`: JPEG, PNG o PDF de hasta 10 MB) y devuelve la lectura: `ok`, `fallida` o `sin_ia`. Que la IA falle no es un error |
| `POST /api/complejos/{complejo_id}/pagos` | Informar o confirmar | Informa el pago: `comprobante_id`, `banco`, `numero_de_operacion`, `fecha_de_transferencia` (no futura ni de más de 365 días), `monto`, `cbu_origen` opcional y `partes` (`unidad_id`, `importe`), que tienen que sumar el monto. No toca la cuenta corriente |
| `GET /api/complejos/{complejo_id}/pagos` | Informar o confirmar | Los pagos informados con su estado |
| `GET /api/complejos/{complejo_id}/pagos/unidades` | Informar o confirmar | Las unidades por las que la persona puede informar |
| `GET /api/complejos/{complejo_id}/pagos/{pago_id}` | Informar o confirmar | Un pago |
| `POST /api/complejos/{complejo_id}/pagos/{pago_id}/confirmacion` | `confirmar_pago_informado` | Lo confirma y lo imputa con la fecha de la transferencia |
| `POST /api/complejos/{complejo_id}/pagos/{pago_id}/rechazo` | `confirmar_pago_informado` | Lo rechaza con `motivo` (3 a 500 caracteres) |
| `POST /api/complejos/{complejo_id}/pagos/{pago_id}/reversion` | `revertir_o_reimputar_pago` | Revierte un pago confirmado que el banco devolvió, con `motivo` |
| `POST /api/complejos/{complejo_id}/pagos/{pago_id}/reimputacion` | `revertir_o_reimputar_pago` | Lo pasa a otra unidad: `desde_unidad_id`, `hacia_unidad_id`, `motivo` (R25) |
| `POST /api/complejos/{complejo_id}/pagos/{pago_id}/comprobante/enlace` | Poder ver el pago | Un enlace firmado de 15 minutos al comprobante |

## Morosidad

| Ruta | Permiso | Qué hace |
|---|---|---|
| `GET /api/complejos/{complejo_id}/morosidad` | `ver_morosidad` | El resumen y las unidades con deuda vencida, con capital, intereses y antigüedad (R20, D-167) |
| `GET /api/complejos/{complejo_id}/morosidad/excel` | `exportar_morosidad` | Los mismos números en un `.xlsx` |
