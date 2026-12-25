# Mapa del código

En qué archivo está cada cosa. Está tomado de los archivos y de la descripción que cada uno trae al principio; si
se agrega, se mueve o se borra uno, este mapa **se reescribe** en el mismo cambio. Los patrones y las fronteras
entre módulos están en [08_arquitectura_propuesta.md](08_arquitectura_propuesta.md); las rutas, en
[17_referencia_de_la_api.md](17_referencia_de_la_api.md); las pantallas, en
[18_pantallas_de_la_web.md](18_pantallas_de_la_web.md).

## Backend · `backend/src/`

Son tres paquetes: `proptech_core` (el dominio), `proptech_api` (FastAPI) y `proptech_worker` (ARQ). Cada módulo
de `proptech_core` se divide igual:

| Carpeta o archivo | Qué lleva |
|---|---|
| `dominio/` | Reglas puras, sin base ni red |
| `aplicacion/` | Casos de uso: leen y escriben la base, autorizan y auditan |
| `adaptadores/` | Lo que habla con afuera: Excel, PDF, Clerk, OpenRouter |
| `puertos.py` | Lo que el módulo le pide a la infraestructura, sin saber quién lo cumple |

No todos tienen las cuatro partes. Los errores de cada módulo están en su `aplicacion/errores.py`.

### `proptech_api`

| Archivo | Qué tiene |
|---|---|
| `app.py` | Arma la aplicación: routers, middleware y traducción de errores |
| `acceso.py` | El token, la identidad vinculada y la sesión con su administración |
| `cuerpos.py` | La base de los cuerpos de alta, con los ids que siempre genera el servidor |
| `errores.py` | Las formas de los errores HTTP |
| `seguimiento.py` | El middleware del `request_id` |
| `salud.py` | `GET` y `HEAD /api/salud` |
| `sesion.py`, `invitaciones.py`, `personal.py` | Sesión, aceptación de invitaciones y personal |
| `georef.py` | Provincias, departamentos y localidades |
| `complejos.py` | Edificios, unidades, grupos, categorías y configuración |
| `importaciones.py` | El padrón y los saldos desde Excel |
| `gastos.py` | Proveedores, gastos, notas de crédito y cargos particulares |
| `liquidaciones.py` | Preliquidación, emisión, distribución, anulación y PDF |
| `cuenta_corriente.py` | Las correcciones del libro |
| `pagos.py` | Comprobantes y pagos informados |
| `morosidad.py` | La morosidad y su Excel |

### `proptech_worker`

| Archivo | Qué tiene |
|---|---|
| `ajustes.py` | La configuración de ARQ |
| `tareas.py` | Las tareas ([19_operacion.md](19_operacion.md#tareas-del-worker)) |
| `corte.py` | El corte puesto en la base para una tarea que se pasó de tiempo (D-158) |
| `prueba.py` | El comando que encola la tarea de prueba |

### `proptech_core/acceso`

| Archivo | Qué tiene |
|---|---|
| `dominio/permisos.py` | La matriz de permisos y el alcance por edificio |
| `dominio/identidad.py`, `dominio/token.py` | La identidad autenticada y la verificación local del token |
| `dominio/eventos.py` | El vocabulario de eventos de la auditoría |
| `dominio/sobres.py` | Tokens de invitación y sobres cifrados con AES-256-GCM |
| `aplicacion/autorizacion.py` | La matriz combinada con las asignaciones de la base |
| `aplicacion/auditoria.py` | El registro de las acciones sensibles |
| `aplicacion/identidad.py`, `aplicacion/sesion.py` | Encontrar a la persona, elegir la administración y registrar el ingreso |
| `aplicacion/usuarios.py`, `aplicacion/datos_de_usuario.py` | Personas y asignaciones, con su validación |
| `aplicacion/invitaciones.py`, `aplicacion/entrega.py` | Aceptar una invitación; generarla y encolar su envío |
| `aplicacion/propietarios.py` | Propietarios dados de alta sin invitar, desde el Excel |
| `aplicacion/alta_inicial.py` | El comando que crea una administración con su super admin |
| `aplicacion/vinculacion_de_desarrollo.py` | El vínculo sin invitación, sólo para el ejemplo de desarrollo |
| `adaptadores/clerk_http.py`, `puertos.py` | El cliente de Clerk y su puerto |

### `proptech_core/complejos`

| Archivo | Qué tiene |
|---|---|
| `dominio/configuracion.py` | La coherencia de una configuración inicial o de una versión |
| `aplicacion/escritura.py` | Crear y editar el edificio, versiones de configuración y estado de migración |
| `aplicacion/unidades.py`, `aplicacion/grupos.py`, `aplicacion/categorias.py` | Escribir el padrón, los grupos y las categorías |
| `aplicacion/lectura.py` | Las lecturas del edificio y de sus unidades |
| `aplicacion/ejemplo.py` | El comando que carga el edificio de ejemplo |

### `proptech_core/importacion`

| Archivo | Qué tiene |
|---|---|
| `dominio/plantilla.py`, `dominio/numeros.py` | La plantilla ya leída y la lectura exacta de números |
| `dominio/padron.py`, `dominio/propietarios.py`, `dominio/saldos.py` | La validación de cada hoja |
| `dominio/comparacion.py` | El borrador contra el control del administrador |
| `aplicacion/importar.py`, `aplicacion/borrador.py` | Subir la plantilla y guardar el borrador de saldos |
| `aplicacion/comparar.py`, `aplicacion/aceptar.py`, `aplicacion/confirmar.py` | Comparar, aceptar las diferencias y confirmar los saldos |
| `aplicacion/ajuste.py` | Corregir un saldo ya confirmado (D-155) |
| `aplicacion/edificio.py` | El alcance y el permiso sobre el edificio |
| `adaptadores/excel.py`, `puertos.py` | El lector de la plantilla y su puerto |

### `proptech_core/gastos`

| Archivo | Qué tiene |
|---|---|
| `dominio/gasto.py`, `dominio/nota_de_credito.py`, `dominio/cargo_particular.py`, `dominio/proveedor.py` | Las reglas de cada uno |
| `aplicacion/gastos.py`, `aplicacion/notas_de_credito.py`, `aplicacion/cargos_particulares.py`, `aplicacion/proveedores.py`, `aplicacion/periodos.py` | Sus casos de uso y en qué período entra lo que llega tarde |
| `adaptadores/excel.py`, `puertos.py` | El lector de la planilla de cargos y su puerto |

### `proptech_core/liquidacion`

| Archivo | Qué tiene |
|---|---|
| `dominio/preliquidacion.py`, `dominio/reparto.py`, `dominio/fondo.py` | Lo que paga cada unidad, el reparto y el fondo de reserva |
| `dominio/controles.py` | Los controles antes de emitir (R34) |
| `dominio/periodos.py`, `dominio/ciclo.py` | El orden de los períodos; cuándo se distribuye o se anula |
| `dominio/emision.py`, `dominio/huella.py` | El pedido de emisión y la huella de lo revisado |
| `dominio/documento.py`, `dominio/nombre_de_archivo.py` | El contenido del PDF y el nombre con que baja |
| `aplicacion/preliquidacion.py`, `aplicacion/emision.py` | Calcular sin escribir; emitir lo revisado |
| `aplicacion/distribucion.py`, `aplicacion/ciclo.py` | Distribuir y anular |
| `aplicacion/lectura.py`, `aplicacion/periodos.py` | Lo emitido, tal como se guardó, y el estado de los períodos |
| `aplicacion/cargos.py` | El cargo cobrado de menos |
| `aplicacion/documentos.py`, `aplicacion/enlaces.py` | El PDF de cada unidad y su enlace firmado |
| `adaptadores/pdf.py`, `puertos.py` | WeasyPrint y el puerto de la cola |

### `proptech_core/cuenta_corriente`

| Archivo | Qué tiene |
|---|---|
| `dominio/estado.py`, `dominio/imputacion.py` | El estado de una cuenta y el orden de imputación (R04) |
| `dominio/intereses.py`, `dominio/cobranza.py` | El interés por mora (R03) y la situación de cobranza (R20, R30) |
| `dominio/pago.py`, `dominio/saldo_inicial.py` | La imputación a la fecha de la transferencia y el saldo inicial (R09) |
| `dominio/errores.py` | Los errores del dominio |
| `aplicacion/cuentas.py` | La cuenta de cada unidad y su candado |
| `aplicacion/emisiones.py`, `aplicacion/liquidar.py` | Emitir y anular en el libro; las lecturas para liquidar |
| `aplicacion/creditos.py`, `aplicacion/pagos.py`, `aplicacion/reversion_de_pago.py` | Créditos, pagos confirmados y su reversión |
| `aplicacion/ubicacion_de_pago.py`, `aplicacion/ajuste_de_interes.py` | En qué unidad quedó un pago; el interés cobrado de más por confirmar tarde |
| `aplicacion/correcciones.py`, `aplicacion/ajustes.py`, `aplicacion/cargos_de_menos.py` | Corregir sin editar (R08) |
| `aplicacion/saldo_inicial.py` | El registro del saldo inicial |
| `aplicacion/lecturas.py`, `aplicacion/cobranza.py`, `aplicacion/morosidad.py` | Las lecturas del libro |
| `adaptadores/excel_de_morosidad.py` | El `.xlsx` de la morosidad |

### `proptech_core/pagos`

| Archivo | Qué tiene |
|---|---|
| `dominio/comprobante.py`, `dominio/pedido.py` | Qué archivo se acepta y la validación del pago informado |
| `dominio/normalizacion.py` | El banco y el número de operación, para detectar repetidos |
| `dominio/propuesta.py`, `dominio/estado.py` | La lectura de la IA validada campo por campo; el estado según los eventos |
| `aplicacion/comprobantes.py`, `aplicacion/informar.py` | Subir y leer el comprobante; informar el pago |
| `aplicacion/resolver.py` | Confirmar, rechazar, revertir y reimputar |
| `aplicacion/lectura.py`, `aplicacion/permisos.py`, `aplicacion/enlaces.py` | Leer los pagos, quién los ve y el enlace firmado |
| `adaptadores/openrouter.py`, `puertos.py` | El lector sobre OpenRouter y su puerto |

### `proptech_core/compartido`

| Archivo | Qué tiene |
|---|---|
| `dinero.py`, `dinero_sqlalchemy.py`, `porcentaje.py`, `superficie.py` | Los tipos exactos, sobre `Decimal` |
| `coeficientes.py`, `reparto.py` | El informe de coeficientes (R01) y el reparto por mayor resto (D-113) |
| `configuracion.py` | Las variables de entorno |
| `parametros.py`, `semilla.py`, `cargador_yaml.py`, `georef.py` | Los lectores de `config/` |
| `base_de_datos.py`, `roles.py`, `tablas_protegidas.py`, `tenant_de_tarea.py` | La base, sus roles, las tablas de sólo agregar y la administración de cada tarea |
| `cola.py`, `conexion_redis.py`, `idempotencia.py`, `reintentos.py` | La cola, y los trabajos que no se repiten |
| `enlaces.py` | La firma de los enlaces de descarga |
| `logs.py`, `seguimiento.py` | Los logs en JSON y el `request_id` |
| `claves.py`, `cuit.py`, `pisos.py`, `tipos_de_unidad.py`, `texto.py` | Claves derivadas del nombre, la validación del CUIT, pisos, tipos de unidad y texto libre |

## Web · `web/src/`

| Carpeta | Qué tiene |
|---|---|
| `app/` | Las pantallas y las rutas ([18_pantallas_de_la_web.md](18_pantallas_de_la_web.md)). En general cada una tiene `page.tsx` (pide los datos en el servidor), `Pantalla.tsx` (la muestra) y `acciones.ts` (escribe); las que cargan datos en un panel suman `Formularios.tsx`. `edificios/[id]/secciones.ts` arma el menú según el permiso |
| `componentes/` | Los componentes compartidos |
| `lib/` | El cliente de la API, el formato, los límites y la sesión |
| `proxy.ts` | El middleware de Clerk y la política de seguridad de contenido |

### `componentes/`

| Archivo | Qué es |
|---|---|
| `Armazon.tsx`, `MenuDelEdificio.tsx`, `CuentaEnBarra.tsx` | La barra superior, el menú lateral y la cuenta |
| `EncabezadoDePantalla.tsx`, `Ayuda.tsx` | El título con su acción principal y el panel de ayuda |
| `Panel.tsx`, `PanelLateral.tsx`, `FilaConIcono.tsx` | Contenido, formularios que se abren al costado y filas con ícono |
| `Formulario.tsx` | El formulario, sus campos y el resumen de errores |
| `Estados.tsx`, `ErrorDePantalla.tsx` | Cargando, vacío, error, sin permiso, no existe y sin sesión; y el error con "Reintentar" |
| `EstadoDeCoeficientes.tsx`, `BarraDeProgreso.tsx` | El estado de los coeficientes y el avance de la puesta a punto |
| `SelectorDePeriodo.tsx`, `problemaDeLectura.tsx`, `useEnvioDePanel.ts` | El mes que se mira, la pantalla de error común a varias lecturas y el envío de un panel que se cierra al terminar |
| `SelectorDeUbicacion.tsx`, `accionesGeoref.ts` | Provincia, departamento y localidad encadenados |
| `SesionDePantalla.tsx` | Las acciones permitidas, para mostrar u ocultar |

### `lib/`

| Archivo | Qué tiene |
|---|---|
| `api/cliente.ts` | El único pedido a la API: cada respuesta sale como un resultado con tipo |
| `api/mensajes.ts` | Los errores de la API traducidos a texto simple |
| `api/tipos.ts`, `api/fixtures/` | La forma de las respuestas y los ejemplos que genera la API real |
| `api/edificios.ts`, `api/resumen.ts`, `api/unidades.ts`, `api/vecinos.ts`, `api/grupos.ts`, `api/categorias.ts`, `api/configuracion.ts`, `api/georef.ts`, `api/importaciones.ts`, `api/liquidaciones.ts`, `api/documentos.ts`, `api/pagos.ts`, `api/morosidad.ts`, `api/personal.ts` | Un archivo por tema |
| `formato.ts` | Montos, porcentajes y fechas en formato argentino, sobre texto |
| `limites.ts`, `pisos.ts`, `textoDeEstados.ts` | Los límites que también exige la API, los pisos y los estados en castellano |
| `sesion.ts`, `seguimiento.ts` | El token, que queda en el servidor, y el `request_id` |
| `color/oklch.ts`, `teclado/useCerrarConEscape.ts` | El contraste de los colores y el cierre con `Esc` |
| `test/` | Ayudas para los tests |

## Tests

| Dónde | Qué prueba |
|---|---|
| `backend/tests/unitarios/` | El dominio, sin base |
| `backend/tests/integracion/` | Los casos de uso y la API contra PostgreSQL y Redis reales (testcontainers). Llevan la marca `integracion` |
| `backend/tests/infra/` | Compose, Caddy, el CI, los respaldos, los scripts y el README |
| `web/src/**/*.test.ts(x)` | Las funciones y los componentes, con Vitest |
| `web/e2e/*.spec.ts` | Las pantallas en Chromium, con Playwright y la API falsa (`api-falsa.ts`, `escenarios*.ts`) |
| `web/e2e/*.test.ts` | La propia API falsa, con Vitest |
| `aceptacion/H-NNN/` | La aceptación congelada de cada historia. No se edita |

Cómo se corren está en el [README](../README.md) y en [19_operacion.md](19_operacion.md#ci).

## Configuración e infraestructura

| Dónde | Qué tiene |
|---|---|
| `config/parametros.yaml` | Los valores iniciales ([04_modelo_de_datos.md](04_modelo_de_datos.md)) |
| `config/semilla/edificio-ejemplo.yaml` | El edificio de ejemplo |
| `config/georef/` | El catálogo de ubicaciones. Su `LEEME.md` dice la fuente, la licencia y cómo se regenera |
| `config/contratos/request-id.json` | Los `request_id` válidos e inválidos que prueban la API y la web |
| `infra/` | Compose, Caddy, respaldos y CI ([19_operacion.md](19_operacion.md)) |
| `infra/compose.humo.yaml` | Una clave de Clerk inventada, sólo para la prueba de humo |
| `backend/pyproject.toml`, `backend/uv.lock` | Las dependencias del backend y la configuración de ruff, mypy y pytest |
| `web/package.json`, `web/pnpm-lock.yaml`, `web/pnpm-workspace.yaml` | Las dependencias de la web |
| `web/biome.json`, `web/tsconfig.json`, `web/vitest.config.ts`, `web/playwright.config.ts`, `web/next.config.ts` | Las herramientas de la web. `next.config.ts` sube a 11 MB el tope de una acción, para el comprobante |
| `.github/workflows/ci.yml`, `.github/dependabot.yml` | El CI y las actualizaciones semanales |
| `.gitleaks.toml` | La búsqueda de secretos |

## Carpetas de trabajo

| Dónde | Para qué |
|---|---|
| `openspec/` | Las especificaciones vigentes (`specs/`), los cambios archivados y las exploraciones |
| `.rein/`, `.claude/`, `.codex/` | El método Rein, y los agentes, comandos y skills de cada herramienta |
| `.active-orchestrator-state.json` | Sólo documenta. No se corre la herramienta que lo usa ([CLAUDE.md](../CLAUDE.md)) |
| `CONTEXTO.md` | Un puntero a esta base, para Rein |

`especificacion/`, `obsidian.md` y los `*.pdf` están en `.gitignore`: no vienen con el repositorio.

## Migraciones

Están en `backend/migraciones/versions/`, en orden y con un nombre que dice qué traen. `ayudas_rls.py` arma las políticas por
administración y `env.py` conecta Alembic con el rol migrador.

| Número | Qué agrega |
|---|---|
| `0001`, `0002` | La base inicial y los trabajos hechos del worker |
| `0003`, `0004` | El acceso mínimo y la auditoría |
| `0005` a `0008` | Edificio y unidad completos, grupos de reparto, modos de coeficientes y categorías |
| `0009`, `0010` | La configuración versionada y su vocabulario de auditoría |
| `0011` a `0016` | Protecciones: el grupo Generales, textos recortados y no vacíos, y la unidad que no cambia de edificio |
| `0017`, `0018` | Los perfiles de la empresa y el consejo único por edificio |
| `0019`, `0020` | El vínculo con Clerk y las invitaciones |
| `0021`, `0022` | El umbral de saldo chico y el vocabulario del padrón |
| `0023`, `0024` | El libro de movimientos y su corrección auditada |
| `0025` a `0028` | La ubicación y los pisos; el vocabulario de editar el edificio y de ver el personal |
| `0029` a `0033` | Proveedores, gastos, CUIT del edificio, notas de crédito, cargos particulares y gasto mensual obligatorio |
| `0034`, `0035` | Los tramos de interés y el saldo inicial |
| `0036` a `0039` | La importación, el borrador de saldos, su confirmación y el ajuste |
| `0040` a `0043` | Un índice de grupos, la liquidación emitida, la distribución con el cargo cobrado de menos y los PDF |
| `0044` a `0047` | Los pagos informados: rechazo, reversión y reimputación |
| `0048`, `0049` | El vocabulario de ver y de exportar la morosidad |
