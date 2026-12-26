# Manual funcional de PropTech

> Versión inicial, 25/12/2026. Explica qué hace el sistema **hoy** y cómo se usa, pantalla por pantalla. Lo que
> todavía no está construido se dice en [qué no hace todavía](#12--qué-no-hace-todavía). Si una pantalla cambia, este
> manual **se reescribe** en el mismo cambio.
>
> Las capturas son de la aplicación real con **datos inventados** de prueba. Los números de una captura no tienen
> por qué coincidir con los de otra.

## Contenido

1. [Qué es PropTech](#1--qué-es-proptech)
2. [Quién lo usa y qué puede hacer](#2--quién-lo-usa-y-qué-puede-hacer)
3. [Entrar y moverse](#3--entrar-y-moverse)
4. [Poner en marcha un edificio](#4--poner-en-marcha-un-edificio)
5. [Traer un edificio que ya funcionaba](#5--traer-un-edificio-que-ya-funcionaba)
6. [Cargar los gastos del mes](#6--cargar-los-gastos-del-mes)
7. [Liquidar y emitir](#7--liquidar-y-emitir)
8. [Pagos: lo que hace el vecino](#8--pagos-lo-que-hace-el-vecino)
9. [Pagos: lo que hace el administrador](#9--pagos-lo-que-hace-el-administrador)
10. [Ver quién debe](#10--ver-quién-debe)
11. [Corregir errores](#11--corregir-errores)
12. [Qué no hace todavía](#12--qué-no-hace-todavía)
13. [Problemas frecuentes](#13--problemas-frecuentes)
14. [Palabras que usa el sistema](#14--palabras-que-usa-el-sistema)

---

## 1 · Qué es PropTech

Es un sistema web para administrar edificios en propiedad horizontal. El administrador carga los gastos del mes,
el sistema calcula cuánto paga cada unidad, genera el PDF de cada expensa y lleva la cuenta de quién pagó y quién
debe. El vecino avisa su pago subiendo el comprobante.

**La plata nunca pasa por PropTech**: el vecino transfiere a la cuenta del consorcio, como siempre.

![Mapa general de los procesos](bpmn/00_mapa_general.svg)

### Las cinco ideas que hay que saber

1. **Nada se cobra sin aprobar.** Un gasto cargado queda en borrador hasta que alguien lo aprueba.
2. **Se mira antes de emitir.** La preliquidación muestra todo sin guardar nada.
3. **Lo emitido no cambia.** Aunque después se modifique un gasto o la configuración.
4. **Un pago informado no baja la deuda.** La baja cuando el administrador lo confirma.
5. **Nada se borra.** Los errores se corrigen con un movimiento nuevo, que dice quién, cuándo y por qué.

### Un mes típico

```mermaid
timeline
    title De un mes al siguiente
    Durante el mes : Cargar gastos y cargos : Aprobarlos
    Al cierre : Revisar la preliquidación : Resolver los controles : Emitir
    Después de emitir : Controlar los PDF : Distribuir
    Hasta el vencimiento : Los vecinos informan sus pagos : Confirmar o rechazar
    Después del vencimiento : Mirar la morosidad
```

---

## 2 · Quién lo usa y qué puede hacer

| Perfil | Qué ve | Qué hace |
|---|---|---|
| **Super admin** | Todos los edificios de su administración | Todo. Es el único que crea edificios e invita personas |
| **Administrador principal** | Todos los edificios | Todo lo del edificio, incluidas las correcciones |
| **Administrador por edificio** | Los que tiene asignados | Configura, carga, emite y confirma pagos |
| **Contador** | Todos o los asignados | Mira. Puede exportar la morosidad |
| **Auxiliar** | Los asignados, sin las liquidaciones | Mira |
| **Consejo** | Su edificio | Mira. De las liquidaciones, sólo las distribuidas |
| **Vecino** | Sus unidades | Informa sus pagos y sigue su estado |

### Las acciones importantes, una por una

| Acción | Super admin | Admin. principal | Admin. por edificio | Contador, auxiliar y consejo | Vecino |
|---|:-:|:-:|:-:|:-:|:-:|
| Crear edificios e invitar | Sí | No | No | No | No |
| Configurar el edificio | Sí | Sí | Sí | No | No |
| Cargar y aprobar gastos | Sí | Sí | Sí | No | No |
| Emitir y distribuir | Sí | Sí | Sí | No | No |
| Anular una liquidación | Sí | Sí | No | No | No |
| Aceptar una alerta bloqueante | Sí | Sí | No | No | No |
| Confirmar o rechazar un pago | Sí | Sí | Sí | No | No |
| Revertir o reimputar un pago | Sí | Sí | No | No | No |
| Confirmar los saldos de arranque | Sí | Sí | No | No | No |
| Ver la morosidad | Sí | Sí | Sí | Sí | No |
| Exportar la morosidad | Sí | Sí | Sí | Sólo el contador | No |
| Informar un pago propio | No | No | No | No | Sí |

El menú y los botones cambian según el perfil: **si no ves un botón de este manual, es que tu perfil no lo tiene**.
La lista completa de permisos está en [03_actores_y_roles.md](03_actores_y_roles.md).

---

## 3 · Entrar y moverse

### Entrar por primera vez

Nadie se anota solo: primero lo invitan.

1. Llega un mail con un enlace. Vence a los 7 días.
2. Al abrirlo, se ingresa con una cuenta o se crea una. Se puede usar contraseña, un enlace por mail o Google.
3. El mail de la cuenta tiene que ser **el mismo** al que llegó la invitación.
4. Se toca **Aceptar e ingresar**.

![Proceso de ingreso e invitación](bpmn/01_ingreso_e_invitacion.svg)

Si la invitación se abre con otra cuenta ya ingresada, la pantalla lo avisa y ofrece **Usar otra cuenta**.

Quien trabaja con más de una administración elige con cuál entrar:

![Elegir una administración](imagenes/elegir-administracion.png)

### Las partes de la pantalla

![Resumen del edificio, con la ayuda abierta](imagenes/resumen-ayuda.png)

- **A la izquierda**, el menú del edificio, en tres grupos: El edificio, Liquidación y Configuración.
- **Arriba**, el camino para volver a "Mis edificios" y tu cuenta.
- **Al lado del título**, el botón **Ayuda**: para qué sirve la pantalla, qué hacer y qué pasa después.
- **Arriba a la derecha**, la acción principal de esa pantalla.

### Invitar al personal

Sólo el super admin. Desde "Mis edificios", entrar a **Personal** y tocar **Invitar a alguien**.

![Invitar a alguien](imagenes/d-invitar.png)

1. Completar nombre y email.
2. Elegir el perfil y si trabaja en toda la empresa o en un edificio.
3. Tocar **Invitar**.

La lista muestra si la invitación está pendiente, aceptada o si no se pudo enviar. En ese último caso se revoca y se
invita de nuevo. El administrador principal ve al personal que está por debajo de él, sin poder modificarlo.

---

## 4 · Poner en marcha un edificio

![Proceso de alta de un edificio](bpmn/02_alta_del_edificio.svg)

### Crear el edificio

**Mis edificios** es la primera pantalla: muestra cada edificio y cuánto le falta para poder liquidar.

![Mis edificios](imagenes/edificios.png)

Para sumar uno, el super admin toca **Nuevo edificio**.

![Nuevo edificio](imagenes/d-nuevo-edificio.png)

La provincia, el departamento y la localidad se eligen de listas. Los pisos y subsuelos importan: definen qué pisos
se pueden elegir después para cada unidad.

### Los siete pasos

El **Resumen** muestra qué falta para poder liquidar y lleva directo a cada paso.

![Resumen del edificio](imagenes/resumen.png)

Un edificio nuevo ya nace con algunos pasos hechos, porque trae valores de fábrica: interés del 3 % mensual, sin
fondo de reserva, vencimiento el día 10, un grupo "Generales" y nueve categorías.

### Unidades

En **Unidades** se toca **Agregar unidad** y se completa el identificador (por ejemplo "1A"), el tipo, el piso, la
superficie y el coeficiente.

![Agregar una unidad](imagenes/d-agregar-unidad.png)

![Padrón de unidades](imagenes/unidades.png)

> **El coeficiente** es la parte que paga cada unidad. Se escribe como número: 0,250000 es el 25 %. **Todos
> juntos tienen que sumar 1**, que es el 100 %. Si no suman, el sistema dice cuánto falta o sobra y no deja emitir.

Para muchas unidades conviene [importarlas desde Excel](#5--traer-un-edificio-que-ya-funcionaba).

Tocando el identificador se corrige una unidad. El super admin puede desde ahí **agregar un vecino**, indicando si
es propietario o inquilino; eso le manda la invitación.

### Grupos de reparto

Un grupo dice **qué unidades pagan un gasto** y cómo lo dividen. "Generales" son todas y no se edita. Para el
ascensor o las cocheras se crea otro con **Agregar grupo**.

![Agregar un grupo](imagenes/d-agregar-grupo.png)

| Método | Cómo divide |
|---|---|
| Coeficiente, renormalizado | Usa el coeficiente general, ajustado para que las del grupo sumen 100 % |
| Coeficiente, propios | Se escribe un coeficiente especial para cada unidad del grupo |
| Superficie | Por los metros cuadrados |
| Partes iguales | Todas pagan lo mismo |

### Categorías

Son los rubros de los gastos. Se pueden agregar, renombrar, ordenar y desactivar. Si se marca que **tiene que haber
un gasto de esa categoría todos los meses**, el sistema avisa cuando falta.

![Categorías de gasto](imagenes/categorias.png)

### Intereses y vencimiento

![Cambiar la configuración](imagenes/d-configuracion.png)

Con **Cambiar configuración** se carga una versión nueva que dice **desde qué fecha rige**. La anterior queda en el
historial y lo ya emitido no cambia.

| Dato | Qué es |
|---|---|
| Tasa mensual | El interés por pagar tarde. Siempre simple, sin interés sobre interés |
| Días de gracia | Días después del vencimiento sin cobrar interés |
| Forma de cálculo | Por día de atraso o por mes entero |
| Fondo de reserva | Porcentaje que se suma sobre la parte ordinaria |
| Día de vencimiento | Del 1 al 28 |
| Modalidad | Dejar **Único**. El doble vencimiento todavía no tiene su cálculo y **no deja emitir** |

### El último paso: los saldos de antes

- Si el edificio **no trae deudas**, se confirma en **Confirmar sin saldos previos**.
- Si las trae, se importan, como explica el punto siguiente.

Las dos confirmaciones las hacen el super admin o el administrador principal y **no se deshacen**.

![Confirmar sin saldos previos](imagenes/saldos-previos.png)

---

## 5 · Traer un edificio que ya funcionaba

![Proceso de migración de saldos](bpmn/03_migracion_de_saldos.svg)

### Subir la planilla

Desde el Resumen o desde Unidades, con **Importar desde Excel**.

![Importar desde Excel](imagenes/importar.png)

1. Tocar **Descargar plantilla**.
2. Completar las hojas:

| Hoja | Qué lleva | Columnas |
|---|---|---|
| Unidades | Una fila por unidad | Unidad, Tipo, Piso, Coeficiente, Superficie m2, Propietario, Email |
| Saldos | Lo que debe cada unidad, por período | Unidad, Período, Vencimiento, Concepto, Importe, Interés acumulado |
| Control | El saldo que informó el administrador anterior | Unidad, Saldo según el administrador |

3. Elegir el archivo y la **fecha de migración**, que es desde cuándo lleva las cuentas PropTech.
4. Tocar **Importar**.

Si hay un error, **no se carga nada** y se informa la hoja, la fila y la columna. El archivo puede tener hasta 2 MB y
2.000 filas. Importar no le manda mails a nadie.

### Comparar y confirmar

![Comparación de saldos](imagenes/comparacion.png)

La pantalla compara cada unidad. **Los totales pueden coincidir y haber errores igual**: en la captura, la 1A tiene
$ 10.000 de más y la 2A, $ 10.000 de menos.

1. Revisar las diferencias. Si el archivo está mal, corregirlo y subirlo de nuevo.
2. Si están bien así, tocar **Aceptar diferencias**. Queda registrado quién y cuándo.
3. Tocar **Confirmar saldos**. Es una sola vez por edificio.

Si después aparece que a una unidad se le cargó de menos, ver [corregir errores](#11--corregir-errores).

---

## 6 · Cargar los gastos del mes

![Proceso de gastos](bpmn/04_gastos.svg)

### Gastos

En **Gastos** se elige el mes. Arriba está lo que falta revisar; abajo, lo aprobado, que es lo que se cobra.

![Gastos del mes](imagenes/gastos.png)

**Cargar un gasto**

1. Tocar **Cargar gasto**.
2. Completar el concepto, el **importe total con IVA**, el período, la categoría, el grupo y si es ordinario o
   extraordinario. El proveedor es opcional.
3. Si hay factura, completar sus cuatro datos. Sirven para que no se cargue dos veces.
4. Guardar. Queda en **borrador**.

![Cargar un gasto](imagenes/d-cargar-gasto.png)

**Aprobarlo**: revisar y tocar **Aprobar**. Un gasto aprobado ya no se edita.

![Aprobar un gasto](imagenes/d-aprobar-gasto.png)

| Lo que puede aparecer | Qué quiere decir |
|---|---|
| "El receptor de la factura no es el CUIT del edificio" | Es un aviso. Conviene revisar que la factura sea del consorcio |
| "Es de noviembre, que ya se emitió: se cobra en diciembre" | Llegó tarde y se cobra en el primer mes sin emitir |
| "Faltan gastos obligatorios" | Una categoría marcada como obligatoria no tiene gasto ese mes |

**Nota de crédito**: en la factura aprobada, tocar **Cargar nota de crédito**. No puede superar lo que queda de la
factura y baja lo que se reparte.

### Cargos particulares

Es lo que paga **una sola unidad**: una multa, el uso del SUM, un consumo.

![Cargos particulares](imagenes/cargos.png)

Se cargan de a uno con **Cargar cargo**, con su motivo, o juntos con **Importar desde Excel**. La planilla lleva
tres columnas (unidad, concepto e importe) y la primera fila es el encabezado. Si una fila está mal no se carga
ninguna. También hay que aprobarlos.

### Proveedores

La lista de a quién le paga el edificio. Si ya no trabaja más se desactiva, y sus gastos quedan como estaban.

![Proveedores](imagenes/proveedores.png)

---

## 7 · Liquidar y emitir

![Proceso de preliquidación y emisión](bpmn/06_preliquidacion_y_emision.svg)

### Preparar

En **Liquidaciones** se toca **Preparar la liquidación de** y el mes que sigue. Los meses van en orden: no se puede
saltear uno.

![Lista de liquidaciones](imagenes/liquidaciones.png)

### Revisar la preliquidación

![Preliquidación](imagenes/preliquidacion.png)

Muestra lo que va a pagar cada unidad, los gastos por categoría y los totales. **Mirarla no guarda nada**. Si algo
está mal, se corrige el gasto y se vuelve a abrir.

> **Cómo se forma el total de una unidad**: su parte de los gastos ordinarios, más el fondo de reserva, más su parte
> de los extraordinarios, más sus cargos particulares, más los intereses por deuda vencida.

### Los controles

![Controles antes de emitir](imagenes/controles.png)

| Nivel | Qué hacer | Ejemplos |
|---|---|---|
| **Duro** | Corregirlo. No se puede aceptar | Faltan confirmar los saldos; los coeficientes no suman 100 %; un grupo da negativo; doble vencimiento elegido |
| **Bloqueante** | Revisarlo y, si está bien, aceptarlo. Sólo super admin o administrador principal | Facturas leídas con dudas |
| **Advertencia** | Leerlo. Se puede emitir igual | Facturas sin leer; falta un gasto obligatorio; pagos sin confirmar |

### Emitir

![Emitir la liquidación](imagenes/emitir.png)

1. Tocar **Emitir liquidación**.
2. Mirar el total y el vencimiento. Con **Correr el vencimiento** se cambia sólo ese mes, con su motivo.
3. Tocar **Confirmar**.

Desde ese momento cada unidad tiene su deuda. Mientras no se distribuya ni se emita el mes siguiente, se puede anular
con un motivo; la captura es anterior a ese aviso. Si alguien cambió algo mientras tanto, el sistema no emite y pide
revisar otra vez.

### Controlar, distribuir o anular

![Liquidación emitida](imagenes/emitida.png)

- **Distribuir** la da por definitiva: el consejo la puede ver y **ya no se puede anular**. No manda mails.
- **Anular**, con motivo, vuelve cada deuda a como estaba y deja emitir el mes de nuevo. Lo hacen el super admin o el
  administrador principal, sólo si no se distribuyó ni se emitió el mes siguiente.

![Proceso de distribución, anulación y PDF](bpmn/07_distribucion_y_documentos.svg)

### Los PDF

![Documentos de la liquidación](imagenes/documentos.png)

El sistema genera solo dos PDF por unidad: **Completa**, para el propietario, y **Sin extraordinaria**, para el
inquilino. Se bajan con un enlace que vence a los 15 minutos. Si alguno dice **Fallido**, se toca **Reprocesar**.

Hoy los PDF los baja la administración y los reparte por su cuenta: el vecino todavía no los puede bajar.

---

## 8 · Pagos: lo que hace el vecino

![Proceso de pago informado](bpmn/08_pago_informado.svg)

El vecino entra a su edificio y va directo a **Mis pagos**. Funciona desde el celular.

| Mis pagos | Informar un pago |
|---|---|
| ![Mis pagos en el celular](imagenes/movil-mis-pagos.png) | ![Informar un pago en el celular](imagenes/movil-mis-pagos-informar.png) |

1. Transferir a la cuenta del consorcio.
2. Tocar **Informar un pago** y elegir la foto o el PDF del comprobante, de hasta 10 MB.
3. Revisar banco, número de operación, fecha y monto. Si el sistema pudo leer el comprobante ya vienen escritos; si
   no, se completan a mano.
4. Escribir cuánto es de cada unidad. **Las partes tienen que sumar el monto del pago.**
5. Tocar **Enviar**.

![Datos leídos del comprobante](imagenes/d-informar-leido.png)

| Estado | Qué quiere decir |
|---|---|
| **Informado** | El administrador todavía no lo revisó. La deuda no bajó |
| **Confirmado** | Ya se descontó de la cuenta |
| **Rechazado** | No se aceptó. Abajo está el motivo y se puede informar de nuevo |
| **Revertido** | Se había confirmado y el banco lo devolvió. La deuda volvió |

---

## 9 · Pagos: lo que hace el administrador

![Bandeja de pagos](imagenes/pagos.png)

1. Tocar **Ver comprobante** y compararlo con lo informado y con la cuenta del banco.
2. Si está bien, **Confirmar**. Si no, **Rechazar** con un motivo, que el vecino va a leer.

![Confirmar un pago](imagenes/d-confirmar-pago.png)

Al confirmar, el sistema aplica la plata solo:

![Orden en que se aplica un pago](imagenes/grafico_orden_de_pago.svg)

- Vale la **fecha de la transferencia**, no la de la confirmación. Si se había cobrado interés de más, se devuelve
  como crédito.
- Lo que sobra queda a favor y se descuenta de la próxima liquidación.
- La misma operación del mismo banco no se acepta dos veces en el edificio.

Si un vecino mandó el comprobante por otro medio, el administrador lo carga por él con **Informar un pago**.

---

## 10 · Ver quién debe

![Morosidad](imagenes/morosidad.png)

La lista se calcula en el momento, con los morosos críticos primero.

| Situación | Qué quiere decir |
|---|---|
| **Moroso crítico** | Debe dos o más liquidaciones vencidas |
| **Con deuda vencida** | Debe algo vencido, sin llegar a crítico |
| **Bajo el umbral** | Debe menos que el monto chico configurado, $ 500 de fábrica. No se reclama, pero la deuda sigue |

El interés que muestra es el registrado hasta la fecha que dice la pantalla: el que corrió después se suma en la
próxima liquidación. **Exportar a Excel** baja la misma lista.

![Proceso de morosidad](bpmn/10_morosidad.svg)

---

## 11 · Corregir errores

Primero, encontrar el caso:

| Qué pasó | Qué hacer | Dónde | Quién |
|---|---|---|---|
| Un gasto en borrador está mal | **Editar** | Gastos | Administradores |
| Un gasto aprobado tenía un importe de más | **Cargar nota de crédito**, si es una factura | Gastos | Administradores |
| La liquidación está emitida, sin distribuir | **Anular** y emitir de nuevo | Liquidación | Super admin o admin. principal |
| Ya se distribuyó y a una unidad se le cobró de menos | **Cargo cobrado de menos** | Liquidación | Super admin o admin. principal |
| Al migrar, a una unidad se le cargó de menos | **Ajustar saldo inicial** | Unidades | Super admin o admin. principal |
| El banco devolvió un pago confirmado | **Revertir** | Pagos | Super admin o admin. principal |
| El pago se acreditó en otra unidad | **Reimputar** | Pagos | Super admin o admin. principal |
| A una unidad se le cobró **de más** | Todavía **no tiene pantalla**: lo tiene que hacer el equipo técnico | No existe | Super admin o admin. principal |

Todas piden un motivo y ninguna borra lo anterior.

![Cargo cobrado de menos](imagenes/d-cobrado-de-menos.png)

![Ajustar el saldo inicial](imagenes/d-ajuste.png)

![Reimputar un pago](imagenes/d-reimputar.png)

Un cargo cobrado de menos o un ajuste de saldo inicial es una **deuda nueva**: vence ese día y, si no se paga, suma
interés desde el siguiente.

![Proceso para corregir lo emitido](bpmn/11_corregir_lo_emitido.svg)

---

## 12 · Qué no hace todavía

| No existe todavía | Cambio previsto |
|---|---|
| Que el vecino vea cuánto debe, en qué se gastó y baje su PDF | 11 |
| Una vista propia para el consejo | 12 |
| Emails de vencimiento y de mora | 13 |
| Leer facturas solo, con QR o inteligencia artificial | 14 |
| Cruzar los pagos con el extracto del banco | 9 |
| Libre deuda, perdonar intereses y marcar deudas en juicio | 10b |
| Cambio de titular de una unidad | 4d |
| Reglas propias de cada edificio | 6b |
| Doble vencimiento, ingresos del consorcio y descuento por pronto pago | Falta decidir la regla |

**Antes de usarlo con datos reales** faltan, entre otras cosas, el edificio piloto (P1), que un administrador o un
contador valide los valores de plata (P42) y el texto legal del aviso de privacidad, que hoy es un borrador. La
lectura automática de comprobantes nunca se probó contra el servicio real.

---

## 13 · Problemas frecuentes

| Qué pasa | Por qué | Qué hacer |
|---|---|---|
| "Tu cuenta no tiene acceso todavía" | Se entró con un mail distinto al invitado, o falta la invitación | Cerrar sesión y entrar con el mail correcto, o pedir la invitación |
| No aparece un botón | Tu perfil no tiene ese permiso | Ver la [tabla de perfiles](#2--quién-lo-usa-y-qué-puede-hacer) |
| No se puede emitir | Hay un control duro sin resolver | Leer "Controles antes de emitir" |
| "Falta emitir el período anterior" | Los meses van en orden | Emitir primero el mes que falta |
| "La preliquidación cambió" | Alguien modificó algo mientras la mirabas | Revisarla de nuevo y emitir |
| No deja guardar una factura | Ya está cargada en el edificio | Buscarla en Gastos, también en otros meses |
| El Excel no carga nada | Hay al menos un error | Corregir las filas que indica y subirlo de nuevo |
| El vecino pagó y sigue debiendo | El pago está informado, sin confirmar | Confirmarlo en Pagos |
| El enlace del PDF no abre | Venció a los 15 minutos | Volver a tocar **Descargar** |
| "Tu sesión expiró" | Pasó mucho tiempo | Ingresar de nuevo |

---

## 14 · Palabras que usa el sistema

| Palabra | Qué es |
|---|---|
| **Coeficiente** | La parte del total que paga cada unidad |
| **Período** | El mes que se liquida |
| **Preliquidación** | La cuenta del mes antes de emitir. No guarda nada |
| **Emitir** | Dejar la deuda del mes anotada en cada unidad |
| **Distribuir** | Dar la liquidación por definitiva |
| **Ordinaria y extraordinaria** | Los gastos de todos los meses y los que no se repiten, como una obra |
| **Cargo particular** | Lo que paga una sola unidad |
| **Fondo de reserva** | Un porcentaje extra que el edificio guarda |
| **Imputar** | Decidir qué deuda cubre un pago |
| **Reimputar** | Pasar un pago a otra unidad |
| **Revertir** | Dejar sin efecto un pago confirmado que el banco devolvió |
| **Saldo a favor** | Lo que pagó de más y se descuenta después |

El glosario completo está en [11_glosario.md](11_glosario.md).

## Para seguir leyendo

- [Manual de reglas para verificar con inmobiliarias](22_manual_de_reglas_de_negocio.md)
- [Procesos en BPMN](23_procesos_bpmn.md)
- [Módulos del sistema](24_modulos_del_sistema.md)
- [Historias de usuario](06_funcionalidades.md)
