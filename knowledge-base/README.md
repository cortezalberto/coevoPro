# PropTech — Base de Conocimiento

Plataforma para administrar edificios en propiedad horizontal (y después barrios privados) en
Mendoza: liquidación de expensas, cuenta corriente de cada unidad, pagos y portal del vecino.
Proyecto de Alberto Cortez (lo trabaja también con el nombre **koris**) y Juan Ignacio Sarmiento.

Esta carpeta es **la fuente de verdad del MVP**. Todo lo que se construya sale de acá: si el código
contradice estos archivos, el error está en el código o hay que tomar una decisión nueva. Reemplaza a
`conocimiento/` desde la adopción de Active Stack v1 (D-093): misma fuente, estructura y nombres de
archivo del formato v1, sin renumerar ningún ID del proyecto (R, D, P, HU, L).

## Estado

El estado de cada cambio (qué está archivado, en curso o pendiente) vive **sólo en** `CHANGES.md`;
el detalle de cada uno está en `12_fichas_de_changes.md` y las preguntas abiertas, en
`10_preguntas_abiertas.md`.

## Cómo leer los IDs

| Prefijo | Qué es | Dónde vive |
|---|---|---|
| `R` (R01 a R41) | Reglas de negocio | `05_reglas_de_negocio.md` |
| `D-NNN` (D-001 en adelante) | Decisiones de este proyecto | `09_decisiones_y_supuestos.md` |
| `P` (P1 a P71) | Preguntas, abiertas y resueltas | `10_preguntas_abiertas.md` |
| `H-NNN` (H-001 en adelante) | Historias construidas con Rein (D-146), con su aceptación y su evidencia | `HISTORIAS.md` |
| `HU-X#` | Historias de usuario (A de administrador, V de vecino, C de consejo) | `06_funcionalidades.md` |
| `L-NNN` | Lecciones aprendidas de un cambio ya cerrado | `15_lecciones.md` |
| `SU-NN` | Supuestos | `09_decisiones_y_supuestos.md` |
| `IN-NN` | Inconsistencias detectadas | `10_preguntas_abiertas.md` |
| `C-NN` | Numeración secuencial de los cambios en Active Stack v1 | `CHANGES.md` |
| Código propio del cambio (`1a`, `6b`, `10b`, …) | El mismo que ya usan el roadmap, `openspec/changes/` y las decisiones archivadas; no se renumera (D-093) | `CHANGES.md`, `12_fichas_de_changes.md` |
| "principio N de Alberto" | Un principio del documento **"Arquitectura de koris, contada a lo criollo"** de Alberto Cortez (ProTecc) | Citado en reglas y decisiones; el documento no está en este repositorio |
| `Q1` a `Q18` | Preguntas del documento de Alberto (el mismo de arriba) | Citadas en `10_preguntas_abiertas.md`; el documento no está en este repositorio |
| `ProTecc` + letra y número (`G1`, `A1`, `B5`, `W3`…) | Un caso del catálogo de la especificación o el documento de Alberto | Citado en `05_reglas_de_negocio.md`, `09_decisiones_y_supuestos.md` y `16_proyecto_final.md` |
| `F1` a `F13` (y variantes como `F2c`) | Un hallazgo del **rompedor** sobre un cambio puntual (por ejemplo, el 1c) | Citado en `12_fichas_de_changes.md` y `15_lecciones.md` |
| `A1`, `M12`, `B6`… (sin el prefijo `ProTecc`) | Un hallazgo de la **auditoría de Alberto del 13/10** | Citado en el `design.md` del cambio que lo resuelve (por ejemplo, `openspec/changes/archive/2026-10-14-cola-logs-y-respaldos/design.md`) |
| `D1`, `D2`… (sin guion, numeración propia de cada `design.md`, no un rango único del proyecto) | Una decisión de diseño de un cambio puntual; **no es lo mismo** que una `D-NNN` de `09_decisiones_y_supuestos.md` | `openspec/changes/archive/*/design.md` de cada cambio (el 1d retoma algunos números del 1c, de donde se partió, D-087) |

## Índice de Archivos

| Archivo | Contenido | Cómo se actualiza |
|---------|-----------|--------------------|
| [01_vision_y_objetivos.md](01_vision_y_objetivos.md) | Propósito, objetivos por actor, alcance, hitos M1 a M3, diferencias con la especificación original | Se reescribe |
| [02_descripcion_general.md](02_descripcion_general.md) | Stack tecnológico, arquitectura general, integraciones externas, API REST | Se reescribe |
| [03_actores_y_roles.md](03_actores_y_roles.md) | Actores del sistema, RBAC, rutas públicas | Se reescribe |
| [04_modelo_de_datos.md](04_modelo_de_datos.md) | Dominios, ERD, entidades, seed data | Se reescribe |
| [05_reglas_de_negocio.md](05_reglas_de_negocio.md) | Las reglas de cálculo (R01 a R41, agrupadas por dominio), cada una con su estado y los tests mínimos que la verifican | Se reescribe |
| [06_funcionalidades.md](06_funcionalidades.md) | Historias de usuario (HU-\*) por épica, con criterios de aceptación y reglas relacionadas | Se reescribe |
| [07_flujos_principales.md](07_flujos_principales.md) | Flujos extremo a extremo con sus casos de error | Se reescribe |
| [08_arquitectura_propuesta.md](08_arquitectura_propuesta.md) | Patrones aplicados, estructura de directorios, seguridad, variables de entorno | Se reescribe |
| [09_decisiones_y_supuestos.md](09_decisiones_y_supuestos.md) | Las decisiones (D-001 en adelante) con su fecha, lo descartado, el porqué y quién decidió; supuestos (SU) | **Sólo se agrega** |
| [10_preguntas_abiertas.md](10_preguntas_abiertas.md) | Inconsistencias (IN) y preguntas (P1 a P71) priorizadas, con la sección "Para Alberto" | Se reescribe: cada respuesta sale de acá y entra como decisión |
| [11_glosario.md](11_glosario.md) | El idioma común. El código usa estos mismos nombres, en español | Se reescribe |
| [12_fichas_de_changes.md](12_fichas_de_changes.md) | El detalle de cada cambio del roadmap (objetivo, reglas, dependencias, qué prueba el rompedor); el estado vive sólo en `CHANGES.md` | Se reescribe |
| [13_motor_de_reglas.md](13_motor_de_reglas.md) | Cómo entra el reglamento propio de cada edificio: el puerto de políticas, GoRules ZEN con su editor visual y el validador propio | Se reescribe |
| [14_forma_de_trabajo.md](14_forma_de_trabajo.md) | Cómo se construye cada cambio: Rein para Juani (D-146, sin rompedor desde D-152) y OPSX para Alberto y el equipo | Se reescribe |
| [15_lecciones.md](15_lecciones.md) | Lo que cada cambio enseñó sobre cómo se rompe el sistema; se lee antes de empezar un cambio | **Sólo se agrega** |
| [16_proyecto_final.md](16_proyecto_final.md) | Las fases posteriores al MVP, cada una con su condición para arrancar | Se reescribe |
| [17_referencia_de_la_api.md](17_referencia_de_la_api.md) | Todas las rutas de la API de hoy, con su permiso y sus errores | Se reescribe |
| [18_pantallas_de_la_web.md](18_pantallas_de_la_web.md) | Las pantallas de hoy, quién las ve y desde dónde se llega | Se reescribe |
| [19_operacion.md](19_operacion.md) | Servicios, redes, tareas del worker, comandos, respaldos, logs y CI | Se reescribe |
| [20_mapa_del_codigo.md](20_mapa_del_codigo.md) | En qué archivo está cada cosa: backend, web, tests, configuración y migraciones | Se reescribe |
| [21_manual_funcional.md](21_manual_funcional.md) | Qué hace el sistema hoy y cómo se usa, pantalla por pantalla, con capturas | Se reescribe |
| [22_manual_de_reglas_de_negocio.md](22_manual_de_reglas_de_negocio.md) | Las reglas en castellano simple, con ejemplos y casillas, para verificar con inmobiliarias y administradores. La fuente sigue siendo el 05 | Se reescribe |
| [23_procesos_bpmn.md](23_procesos_bpmn.md) | Los 16 procesos en BPMN 2.0, con quién hace cada paso, su regla y su pantalla; las fuentes editables están en `bpmn/` | Se reescribe |
| [24_modulos_del_sistema.md](24_modulos_del_sistema.md) | Qué hace cada módulo, para quién, con qué historias, reglas y pantallas, y qué le falta | Se reescribe |

**Por qué dos formas de actualizar**: lo que describe cómo es el sistema hoy se reescribe para que
nunca convivan dos versiones; lo que cuenta cómo llegamos acá sólo se agrega, para no perder el
porqué de cada decisión. Si una decisión cambia, se escribe una nueva que la reemplaza.

## Por dónde empezar si no programás

1. Usar el sistema → [21, manual funcional](21_manual_funcional.md)
2. Revisar las reglas con una inmobiliaria o un administrador → [22, manual de reglas](22_manual_de_reglas_de_negocio.md)
3. Ver los procesos dibujados → [23, procesos en BPMN](23_procesos_bpmn.md)
4. Ver qué hace cada parte → [24, módulos](24_modulos_del_sistema.md) y [06, historias de usuario](06_funcionalidades.md)

## Quick Start para Desarrolladores

1. Entender el dominio → [01](01_vision_y_objetivos.md), [03](03_actores_y_roles.md)
2. Entender los datos → [04](04_modelo_de_datos.md)
3. Entender las reglas → [05](05_reglas_de_negocio.md)
4. Entender la arquitectura → [02](02_descripcion_general.md), [08](08_arquitectura_propuesta.md)
5. Implementar → [07](07_flujos_principales.md), [06](06_funcionalidades.md)
6. Ver qué está construido → [17](17_referencia_de_la_api.md), [18](18_pantallas_de_la_web.md), [19](19_operacion.md), [20](20_mapa_del_codigo.md)
7. Antes de codificar → [10](10_preguntas_abiertas.md), [12](12_fichas_de_changes.md) y `CHANGES.md`

## Cómo se trabaja

El desarrollo sigue el ciclo OPSX (explorar, proponer, construir, verificar, archivar) sobre esta
base. Ningún cambio se programa sin estar escrito antes, y el núcleo financiero se construye con
TDD: cada regla de `05_reglas_de_negocio.md` tiene sus tests escritos antes que el código. Juani
construye con **Rein** (D-146): historias con su aceptación congelada en `HISTORIAS.md` y `aceptacion/`,
sin rompedor (D-152); el detalle está en `14_forma_de_trabajo.md`. Alberto y el equipo trabajan con el
ciclo OPSX de Active Stack v1. Los dos terminan en `openspec archive` y una actualización de esta base,
incluidas las referencias 17 a 20 si cambió una ruta, una pantalla, la operación o la ubicación del código, y los
manuales 21 a 24 si cambió lo que la persona ve o hace.

## Material de origen (no incluido en este repositorio)

Algunos archivos citan rutas como `../especificacion/`. Corresponden al material de partida del
proyecto, que vive fuera de este repositorio:

- La **especificación funcional original** (19 módulos) y su **análisis de coherencia** (48 observaciones, H01 a H48).
- El documento **"Arquitectura de koris, contada a lo criollo"** de Alberto Cortez (7/10/2026).
- La **investigación de mercado** de octubre de 2026.

## Resumen Ejecutivo

PropTech liquida y cobra edificios en propiedad horizontal (y después barrios privados) en Mendoza:
el administrador configura su edificio, carga gastos y facturas, el sistema arma la liquidación y la
emite, el vecino paga por comprobante y el portal le muestra en qué se gasta su expensa. El resumen
en diez líneas, con el stack y los hitos, está al principio de
[01_vision_y_objetivos.md](01_vision_y_objetivos.md).
