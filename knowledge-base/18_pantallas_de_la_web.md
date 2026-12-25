# Pantallas de la web

Qué pantallas existen hoy, a quién se le muestran y desde dónde se llega. Está tomado de `web/src/app/`; si
una pantalla cambia, este archivo **se reescribe** en el mismo cambio. El aspecto y los componentes están en
[`DESIGN.md`](../DESIGN.md); lo que tiene que poder hacer cada persona, en
[06_funcionalidades.md](06_funcionalidades.md).

## Cómo funciona la web

- El navegador habla sólo con Next. Next llama a la API desde el servidor con un único cliente
  (`web/src/lib/api/cliente.ts`), así el token nunca llega al navegador (D-036).
- La administración elegida se guarda en la cookie `proptech_administracion`.
- Cada pantalla muestra u oculta acciones según los permisos de la sesión. Eso es comodidad: **quien frena es
  la API** ([17_referencia_de_la_api.md](17_referencia_de_la_api.md)).
- Toda lectura termina en una de estas respuestas en pantalla: los datos, sin sesión, sin permiso, no existe, o
  un error con reintento.
- Los montos se tratan como texto, nunca con `Number` ni `parseFloat`. Un test lo controla.
- Las fechas y horas se muestran en la hora de Mendoza.
- Cada pantalla del administrador lleva su ayuda "?" (D-102).

## Entrar y elegir

| Dirección | Qué es |
|---|---|
| `/` | No tiene contenido: con sesión lleva a `/edificios` y sin sesión, a `/ingresar` |
| `/ingresar` | Ingreso con Clerk. Con `?cerrar=1` cierra la sesión |
| `/registrarse` | Registro con Clerk, para quien llega con una invitación |
| `/invitacion/{sobre}` | Aceptar una invitación. Sin sesión ofrece ingresar o registrarse y vuelve acá |
| `/elegir-administracion` | Elegir con cuál administración trabajar |
| `/sin-acceso` | La cuenta existe pero no tiene acceso todavía |
| `/privacidad` | Aviso de privacidad. **Es un borrador**: falta el texto legal aprobado (D-130) |

## La administración

| Dirección | Para qué | Quién |
|---|---|---|
| `/edificios` | Mis edificios: unidades, coeficientes, saldos previos y avance de la puesta a punto de cada uno | Quien tiene alguna asignación. "Nuevo edificio" pide `crear_edificio` |
| `/personal` | Ver, invitar, revocar y quitar personal | Verla pide `ver_personal`; gestionarla, `invitar_usuarios_y_asignar_edificios` |

## Un edificio

Todas empiezan con `/edificios/{id}`. El menú tiene tres grupos y sólo muestra las secciones que la persona
puede ver.

| Grupo | Sección | Dirección | Permiso para verla en el menú |
|---|---|---|---|
| El edificio | Resumen | `/edificios/{id}` | `ver_configuracion_del_edificio` |
| El edificio | Unidades | `…/unidades` | `ver_configuracion_del_edificio` |
| El edificio | Grupos | `…/grupos` | `ver_configuracion_del_edificio` |
| Liquidación | Gastos | `…/gastos` | `ver_configuracion_del_edificio` |
| Liquidación | Cargos particulares | `…/cargos-particulares` | `ver_configuracion_del_edificio` |
| Liquidación | Liquidaciones | `…/liquidaciones` | `ver_liquidaciones` |
| Liquidación | Pagos | `…/pagos` | `confirmar_pago_informado` |
| Liquidación | Mis pagos | `…/mis-pagos` | `informar_pago` |
| Liquidación | Morosidad | `…/morosidad` | `ver_morosidad` |
| Configuración | Proveedores | `…/proveedores` | `ver_configuracion_del_edificio` |
| Configuración | Categorías | `…/categorias` | `ver_configuracion_del_edificio` |
| Configuración | Intereses y vencimiento | `…/configuracion` | `ver_configuracion_del_edificio` |

### Qué se hace en cada una

| Pantalla | Qué permite |
|---|---|
| Resumen | Ver los siete pasos de la puesta a punto e ir a cada uno, y editar los datos del edificio, con su CUIT |
| Unidades | Ver el padrón y el informe de coeficientes, crear y editar unidades, dar de alta, revocar y quitar vecinos |
| Grupos | Crear, editar, activar y desactivar grupos de reparto, con sus unidades |
| Proveedores | Agregar, editar la razón social, desactivar y reactivar proveedores |
| Categorías | Crear, renombrar, ordenar, activar y desactivar categorías, y marcar las que tienen que tener un gasto todos los meses |
| Intereses y vencimiento | Ver la configuración vigente y el historial, y crear una versión nueva |
| Gastos | Por mes: cargar, editar y aprobar gastos, cargar una nota de crédito a una factura aprobada, y ver el total por grupo y las categorías obligatorias que faltan. Avisa si la factura es de otro receptor |
| Cargos particulares | Por mes: cargar, editar y aprobar lo que paga una sola unidad, o importarlo desde Excel, con el motivo de cada fila rechazada |
| Liquidaciones | La lista de períodos con su estado y su total, y, con `cargar_gastos_y_preparar_liquidacion`, "Preparar la liquidación de" el mes que sigue. El contador y el consejo abren un período ya emitido |
| Pagos | Confirmar, rechazar, revertir y reimputar pagos, ver el comprobante e informar un pago por un vecino |
| Mis pagos | El vecino ve sus pagos con su estado y el motivo de un rechazo, e informa uno nuevo. Desde "Mis edificios" el enlace lo trae directo acá |
| Morosidad | El resumen, las unidades con deuda y, con `exportar_morosidad`, el Excel |

### Pantallas a las que se llega desde otra

| Dirección | Se llega desde | Qué permite |
|---|---|---|
| `…/importar` | Resumen y Unidades | Bajar la plantilla y subir el Excel del padrón y los saldos |
| `…/importar/comparacion` | Importar | Comparar unidad por unidad, aceptar diferencias y confirmar los saldos |
| `…/saldos-previos` | Resumen | Confirmar que el edificio no trae saldos previos |
| `…/unidades/{unidadId}/ajuste-de-saldo-inicial` | Unidades, con la migración confirmada | Corregir un saldo inicial |
| `…/liquidaciones/{AAAA-MM}` | Liquidaciones | Ver "La liquidación de un período", más abajo |
| `…/pagos/informar` | Pagos | Informar un pago por cualquier unidad |
| `…/mis-pagos/informar` | Mis pagos | Subir el comprobante, corregir lo leído, repartirlo entre unidades y enviarlo |

### La liquidación de un período

La misma dirección muestra dos cosas distintas:

- **Si el período no está emitido**, la preliquidación: los importes, los controles antes de emitir y el botón
  para emitir. Abrirla no escribe nada.
- **Si ya está emitido**, lo guardado: lo que paga cada unidad, el estado de cada PDF, y las acciones de
  distribuir, anular, volver a generar documentos y registrar un cargo cobrado de menos, cada una según su
  permiso.

**Límite conocido** (leído en el código, sin ejecutarlo): la página pide siempre primero la preliquidación, que
exige `cargar_gastos_y_preparar_liquidacion`. Un contador o un integrante del consejo ve la lista, pero al abrir
un período recibe "sin permiso", aunque la API sí le deja leer la liquidación emitida con
`ver_liquidaciones`.

## Rutas que no son pantallas

| Dirección | Qué devuelve |
|---|---|
| `/salud-web` | El estado de la web y de la API |
| `…/importar/plantilla` | La plantilla `.xlsx` |
| `…/morosidad/excel` | El Excel de la morosidad |
| `/documentos/descarga` | El PDF de una expensa, con el token firmado y sin sesión |
| `/comprobantes/descarga` | Un comprobante de pago, con el token firmado y sin sesión |

## Lo que todavía no tiene pantalla

| Qué | Estado |
|---|---|
| Corregir un movimiento con un contra-asiento o un crédito (`/correcciones`) | Sólo por la API. La única corrección con pantalla es el cargo cobrado de menos |
| Portal del vecino: su expensa, su deuda y sus PDF | Cambio **11** |
| Vista propia del consejo | Cambio **12** |
