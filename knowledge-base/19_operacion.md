# Operación

Cómo está compuesto el sistema cuando corre: servicios, redes, tareas de fondo, comandos, respaldos, logs y CI.
Está tomado de `infra/`, `backend/src/proptech_worker/` y `.github/workflows/`; si algo de eso cambia, este
archivo **se reescribe**. Los pasos para levantar el sistema, restaurar un respaldo y conmutar están en el
[README](../README.md), y la tabla de variables de entorno también.

## Servicios

`infra/compose.yaml` define ocho. Sólo Caddy publica puertos (80 y 443).

| Servicio | Qué hace | Espera a | Redes |
|---|---|---|---|
| `db` | PostgreSQL 18.6 | Nadie | `datos` |
| `redis` | La cola. Guarda en disco y nunca descarta trabajos para hacer lugar | Nadie | `datos` |
| `migraciones` | Corre una vez: prepara los roles, aplica las migraciones y vuelve a asegurar los roles | `db` sana | `datos` |
| `api` | FastAPI | `db` sana y migraciones terminadas | `datos`, `aplicacion`, `salida_api` |
| `worker` | Las tareas de fondo (ARQ) | `db` y `redis` sanos y migraciones terminadas | `datos`, `salida_worker` |
| `respaldos` | `pg_dump` al arrancar y después por intervalo | `db` sana y migraciones terminadas | `datos` |
| `web` | Next.js | Nadie | `aplicacion` |
| `caddy` | Entrada única y encabezados de seguridad | `api` y `web` sanas | `borde`, `aplicacion` |

**Redes**: `datos` y `aplicacion` son internas, sin salida a Internet. `salida_worker` le da salida sólo al
worker, que la usa para crear y revocar invitaciones en Clerk. `salida_api` le da salida sólo a la API, que lee
los comprobantes de pago con OpenRouter (D-168).

**Volúmenes**: `datos_postgres`, `datos_redis`, `datos_caddy` y `config_caddy`. Los respaldos van a una carpeta
del host, para que sobrevivan a `docker compose down -v`.

**Endurecimiento**: todos quitan las capacidades del sistema (`cap_drop: ALL`) y sólo `db`, `redis` y `caddy`
recuperan las que necesitan. Los logs de Docker rotan a los 10 MB y conservan cinco archivos.

**Lectura del comprobante con IA**: la hace la **API**, que llama a OpenRouter por `salida_api`. Sin la clave y el
modelo queda en `sin_ia` y no sale a la red. Se comprobó que un contenedor con esas redes llega a OpenRouter;
la lectura con una clave real sigue sin probarse.

### Caddy

- Publica `/api/salud` y responde 404 a cualquier otra dirección `/api/*`. Todo lo demás va a la web.
- **Reemplaza siempre** el `X-Request-ID` que mande el cliente por uno propio.
- Agrega cuatro encabezados de seguridad y quita `Server`, `Via` y `X-Powered-By`.
- Corta a los 30 segundos si el servicio de atrás no responde.
- A un pedido con un host que no es el del sitio le responde 421.

## Tareas del worker

| Tarea | Cuándo corre | Tope |
|---|---|---|
| `enviar_invitacion` | Al invitar a alguien | 30 s |
| `revocar_invitacion_en_clerk` | Al revocar una invitación | 30 s |
| `generar_pdf_de_expensa` | Después de emitir, al reprocesar o por el barrido | 60 s |
| `barrido_de_documentos_pendientes` | Al arrancar y cada 5 minutos. Encola hasta 200 documentos que llevan 120 segundos o más pendientes | 60 s |
| `tarea_de_prueba` | A mano, para comprobar la cola | El general, 120 s |

Una tarea que falla se intenta hasta cinco veces, con esperas de 2, 4, 8 y 16 segundos. Las que tocan la base
corren con un corte puesto en la propia base, así un trabajo dado por vencido no puede confirmar su efecto
después (D-158). Si falta `CLERK_SECRET_KEY`, las invitaciones fallan y se reintentan, pero el worker sigue en
pie.

## Comandos

Corren dentro del contenedor de la API o de migraciones, salvo los scripts de `infra/`.

| Comando | Para qué |
|---|---|
| `infra/arrancar.sh up --build` | Levantar todo, creando antes la carpeta de respaldos con el dueño correcto |
| `python -m proptech_core.acceso.aplicacion.alta_inicial --administracion … --nombre … --email …` | Crear una administración e invitar a su super admin |
| `python -m proptech_core.complejos.aplicacion.ejemplo cargar [--clerk-usuario <id>]` | Cargar el edificio de ejemplo y vincularlo a una cuenta. Sólo con `PROPTECH_ENTORNO=desarrollo` |
| `python -m proptech_core.compartido.semilla <ruta>` | Leer y validar un archivo de semilla |
| `python -m proptech_core.compartido.roles antes` y `… despues` | Preparar y asegurar los roles de la base. Los corre el servicio `migraciones` |
| `python -m proptech_worker.prueba encolar --fallar-veces N` | Encolar la tarea de prueba y ver los reintentos |
| `infra/respaldos/restaurar.sh <archivo> [base_destino]` | Restaurar un respaldo en una base aparte |
| `infra/respaldos/conmutar.sh <base_destino>` | Pasar la aplicación a una base restaurada |

## Respaldos

- El servicio hace uno al arrancar y después cada `RESPALDO_INTERVALO_SEGUNDOS` (un día por defecto), con el
  nombre `proptech-<fecha y hora UTC>.dump`.
- Conserva los últimos `RESPALDO_CONSERVAR` y, además, el más nuevo de cada día de los últimos
  `RESPALDO_CONSERVAR_DIAS`. Por eso puede haber más archivos que la cantidad pedida, nunca menos.
- "El más nuevo" se decide por la fecha de modificación, no por el nombre. Si algún archivo tiene fecha futura,
  ese ciclo no borra nada y lo avisa con `reloj_atrasado` (D-151).
- Sólo borra archivos propios: los que cumplen el patrón completo del nombre.
- No corre como root, corta el volcado a los `RESPALDO_LIMITE_SEGUNDOS` y escribe logs en JSON.
- `restaurar.sh` nunca toca la base en uso. `conmutar.sh` controla antes que la base exista, que esté en la
  última migración y que conserve las mismas políticas de seguridad por fila.

Los scripts son de Bash: en Windows corren en WSL2 o en Git Bash.

## Salud y logs

- `GET /api/salud` mira la base y la cola en paralelo, con un plazo total de 1,5 segundos. `/salud-web` informa
  el estado visto desde la web.
- Los logs salen en JSON y llevan el número de seguimiento (`request_id`), que une un pedido en la web, la API y
  el worker. Su forma está en `config/contratos/request-id.json`.
- Los logs no llevan contraseñas, tokens ni direcciones completas.
- **No hay métricas ni alertas**: nadie recibe un aviso si falla un respaldo o se agota una tarea. Está anotado
  como deuda del cambio 15 en [12_fichas_de_changes.md](12_fichas_de_changes.md).

## Migraciones

Están en el backend y se aplican solas al levantar, en orden. La última es la `0049`. Qué trae cada una
está en [20_mapa_del_codigo.md](20_mapa_del_codigo.md#migraciones), y las tablas, en
[04_modelo_de_datos.md](04_modelo_de_datos.md).

## CI

`.github/workflows/` corre en cada pull request, en cada push a `main` y a mano. Son seis trabajos:

| Trabajo | Qué controla | Límite |
|---|---|---|
| `backend` | Lint, formato, tipos, tests unitarios y de integración contra PostgreSQL real, y el canario | 30 min |
| `web` | Lint, tipos, tests, navegador real con Playwright y el canario | 25 min |
| `humo` | Levanta el stack completo detrás de Caddy y lo prueba | 15 min |
| `ensayo-roles` | Restaura un respaldo y recorre las migraciones de ida y de vuelta | 20 min |
| `shellcheck` | Los scripts de Bash | 5 min |
| `secretos` | Que no haya secretos en el repositorio, con gitleaks | 5 min |

El **canario** escribe un test roto a propósito y exige que la suite falle: prueba que un rojo se ve.

| Script | Para qué |
|---|---|
| `infra/ci/test-backend.sh` | Los tests del backend. Acepta los argumentos de pytest |
| `infra/ci/test-web.sh` | Los tests de la web |
| `infra/ci/test-web-navegador.sh` | Los tests en el navegador, contra una API falsa |
| `infra/ci/canario.sh <backend\|web>` | El canario |
| `infra/ci/humo.sh` | La prueba de humo |
| `infra/ci/ensayo-roles.sh` | El ensayo de roles y migraciones |
| `infra/ci/pasos.sh`, `infra/ci/humo-lib.sh` | Funciones de la prueba de humo; `humo-lib.sh` también la usa el ensayo. No se corren solos |
| `web/e2e/configurar-clerk.sh` | Claves de prueba para los tests en el navegador. No se corre solo |

**Cuidado**: `humo.sh` y `ensayo-roles.sh` terminan con `docker compose down -v`, que borra volúmenes. Por eso
exigen un `PROPTECH_COMPOSE_PROYECTO` propio y se niegan a correr con `proptech`.

**Dependabot** (`.github/dependabot.yml`) propone actualizaciones una vez por semana para las acciones del CI, las
imágenes de Docker y las dependencias del backend y de la web.
