# Procesos del sistema en BPMN

> Versión inicial, 25/12/2026. Cada proceso está dibujado en **BPMN 2.0**, el estándar para diagramar procesos
> de negocio. Sale de [07_flujos_principales.md](07_flujos_principales.md), de
> [05_reglas_de_negocio.md](05_reglas_de_negocio.md) y del código. Si un proceso cambia, su diagrama **se
> reescribe** en el mismo cambio.

## Cómo leer los diagramas

| Símbolo | Qué significa |
|---|---|
| Círculo fino | Dónde empieza el proceso |
| Círculo grueso | Dónde termina. Con un rayo adentro, termina sin poder seguir |
| Rectángulo claro | Una tarea que hace una **persona** |
| Rectángulo color durazno | Una tarea que hace el **sistema** solo |
| Rectángulo con un **+** | Otro proceso completo, con su propio diagrama |
| Rombo con una **X** | Una pregunta: se sigue por un solo camino |
| Rombo con un **+** | Los caminos van en paralelo: hay que completar todos |
| Franja horizontal | Quién es responsable de lo que está adentro |

"Administrador" quiere decir cualquiera de los tres perfiles que operan el edificio: super admin, administrador
principal o administrador por edificio. Cuando un paso está reservado, la franja lo dice.

## Los archivos

Cada proceso tiene dos archivos en [`bpmn/`](bpmn/): el `.svg`, para mirar, y el `.bpmn`, que es la fuente y se
puede **editar** con [bpmn.io](https://demo.bpmn.io) o Camunda Modeler, sin cargo. Al cambiar uno hay que exportar
de nuevo el `.svg` con el mismo nombre.

| N.º | Proceso | Estado | Fuente |
|---|---|---|---|
| 0 | [Mapa general](#0--mapa-general) | Construido | Todo el recorrido |
| 1 | [Ingreso e invitación](#1--ingreso-e-invitación) | Construido | Flujo 0 |
| 2 | [Alta y puesta a punto del edificio](#2--alta-y-puesta-a-punto-del-edificio) | Construido | Flujo 1 |
| 3 | [Migración de saldos desde Excel](#3--migración-de-saldos-desde-excel) | Construido | Flujo 1 |
| 4 | [Gastos y notas de crédito](#4--gastos-y-notas-de-crédito) | Construido | Flujo 2 |
| 5 | [Cargos particulares](#5--cargos-particulares) | Construido | Flujo 2 |
| 6 | [Preliquidación y emisión](#6--preliquidación-y-emisión) | Construido | Flujo 2 |
| 7 | [Distribución, anulación y PDF](#7--distribución-anulación-y-pdf) | Construido | Flujo 2 |
| 8 | [Pago informado y confirmación](#8--pago-informado-y-confirmación) | Construido | Flujo 3 |
| 9 | [Revertir o reimputar un pago](#9--revertir-o-reimputar-un-pago) | Construido | Flujo 5 |
| 10 | [Morosidad](#10--morosidad) | Construido | Flujo 4 |
| 11 | [Corregir lo ya emitido](#11--corregir-lo-ya-emitido) | Construido | Flujo 5 |
| 12 | [Conciliación con el extracto bancario](#12--conciliación-con-el-extracto-bancario) | Planificado, cambio 9 | Flujo 6 |
| 13 | [Condonación, gestión judicial y libre deuda](#13--condonación-gestión-judicial-y-libre-deuda) | Planificado, cambio 10b | Flujo 8 |
| 14 | [Avisos por email](#14--avisos-por-email) | Planificado, cambio 13 | Flujo 9 |
| 15 | [Lectura automática de facturas](#15--lectura-automática-de-facturas) | Planificado, cambio 14 | Flujo 2 |

**Construido** quiere decir que está en el código. **Planificado** es un dibujo de lo que se piensa hacer: puede cambiar.

## 0 · Mapa general

Las tres etapas: poner en marcha el edificio una sola vez, repetir el ciclo cada mes y corregir cuando aparece un error. Cada caja con un **+** es uno de los procesos de abajo.

![Proceso 0: Mapa general](bpmn/00_mapa_general.svg)

<sub>[Archivo editable](bpmn/00_mapa_general.bpmn)</sub>

## 1 · Ingreso e invitación

Nadie entra por su cuenta: primero lo tiene que sumar el super admin. La primera persona de una administración nueva se crea con un comando de operador, que no está en el dibujo.

![Proceso 1: Ingreso e invitación](bpmn/01_ingreso_e_invitacion.svg)

<sub>[Archivo editable](bpmn/01_ingreso_e_invitacion.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Invitar al personal, con perfil y alcance | Super admin | D-106, D-107 | Personal |
| Dar de alta a un vecino con su unidad | Super admin | D-099, D-106 | Unidades |
| Enviar el mail con el enlace, que vence a los 7 días | Sistema | D-107 | No tiene |
| Abrir el enlace e ingresar con contraseña, enlace por mail o Google | Persona invitada | D-108 | Invitación |
| Comprobar que el email verificado sea el invitado | Sistema | D-107 | Invitación |
| Elegir la administración, si trabaja con más de una | Persona invitada | D-099 | Elegir administración |

## 2 · Alta y puesta a punto del edificio

El edificio nace con los valores de fábrica. El resumen muestra siete pasos y cuáles faltan.

![Proceso 2: Alta y puesta a punto del edificio](bpmn/02_alta_del_edificio.svg)

<sub>[Archivo editable](bpmn/02_alta_del_edificio.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Crear el edificio | Super admin | R10, D-128 | Mis edificios |
| Copiar los valores iniciales | Sistema | D-042 | No tiene |
| Cargar las unidades | Administrador | R01 | Unidades |
| Controlar que los coeficientes sumen 100 % | Sistema | R01 | Resumen y Unidades |
| Armar los grupos de reparto | Administrador | R01, D-100 | Grupos |
| Revisar las categorías | Administrador | R16 | Categorías |
| Fijar intereses, fondo y vencimiento | Administrador | R03, R15 | Intereses y vencimiento |
| Confirmar que arranca sin saldos previos | Super admin o administrador principal | R09, R34 | Confirmar sin saldos previos |

## 3 · Migración de saldos desde Excel

Sirve para un edificio que ya venía funcionando. Con un solo error no se carga nada. **Confirmar no se deshace.**

![Proceso 3: Migración de saldos desde Excel](bpmn/03_migracion_de_saldos.svg)

<sub>[Archivo editable](bpmn/03_migracion_de_saldos.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Bajar y completar la plantilla | Administrador | R09 | Importar desde Excel |
| Subirla con la fecha de migración | Administrador | R09, D-155 | Importar desde Excel |
| Validar fila por fila | Sistema | R09 | Importar desde Excel |
| Comparar unidad por unidad | Sistema | R09 | Comparación de saldos |
| Aceptar las diferencias | Super admin o administrador principal | R09 | Comparación de saldos |
| Confirmar los saldos | Super admin o administrador principal | R09, R34 | Comparación de saldos |

## 4 · Gastos y notas de crédito

Un gasto entra en la liquidación sólo si alguien lo aprobó. Si su mes ya se emitió, va al primero sin emitir.

![Proceso 4: Gastos y notas de crédito](bpmn/04_gastos.svg)

<sub>[Archivo editable](bpmn/04_gastos.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Cargar el gasto | Administrador | R12, R16 | Gastos |
| Frenar la factura repetida | Sistema | R12 | Gastos |
| Avisar si el receptor no es el edificio | Sistema | R12 | Gastos |
| Aprobar | Administrador | R12 | Gastos |
| Decidir en qué mes entra | Sistema | D-141, D-168 | Gastos |
| Cargar la nota de crédito | Administrador | R22 | Gastos |

## 5 · Cargos particulares

Lo que paga una sola unidad: una multa, el SUM, un consumo.

![Proceso 5: Cargos particulares](bpmn/05_cargos_particulares.svg)

<sub>[Archivo editable](bpmn/05_cargos_particulares.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Cargar uno a mano | Administrador | R14 | Cargos particulares |
| Importar varios desde Excel | Administrador | R14 | Cargos particulares |
| Validar la planilla; con un error no entra ninguno | Sistema | R14 | Cargos particulares |
| Aprobar cada cargo | Administrador | R14 | Cargos particulares |

## 6 · Preliquidación y emisión

Es el proceso central. Ver la preliquidación no guarda nada. Emitir deja la deuda anotada en cada unidad. Sólo se emite lo que la persona vio: si algo cambió en el medio, se frena.

![Proceso 6: Preliquidación y emisión](bpmn/06_preliquidacion_y_emision.svg)

<sub>[Archivo editable](bpmn/06_preliquidacion_y_emision.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Preparar la liquidación | Administrador | R40 | Liquidaciones |
| Repartir, y sumar fondo, cargos e intereses | Sistema | R01, R03, R07, R13, R14, R15 | Preliquidación |
| Correr los controles | Sistema | R34 | Preliquidación |
| Aceptar una alerta bloqueante | Super admin o administrador principal | R34 | Preliquidación |
| Emitir, o correr el vencimiento y emitir | Administrador | R17 | Preliquidación |
| Congelar los importes y anotar la deuda | Sistema | R06, R08 | No tiene |

## 7 · Distribución, anulación y PDF

Entre emitir y distribuir hay tiempo para controlar. Después de distribuir no se anula. Tampoco se anula si el mes siguiente ya está emitido. **Distribuir no manda mails**: los avisos son el proceso 14.

![Proceso 7: Distribución, anulación y PDF](bpmn/07_distribucion_y_documentos.svg)

<sub>[Archivo editable](bpmn/07_distribucion_y_documentos.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Generar los dos PDF de cada unidad, completo y sin extraordinaria | Sistema | D-106, D-160 | Liquidación emitida |
| Reprocesar los que fallaron | Administrador | D-160 | Liquidación emitida |
| Distribuir | Administrador | R17 | Liquidación emitida |
| Anular con motivo | Super admin o administrador principal | R08, R17 | Liquidación emitida |

## 8 · Pago informado y confirmación

El vecino transfiere a la cuenta del consorcio; la plata nunca pasa por PropTech. La lectura automática del comprobante necesita una clave configurada y **nunca se probó contra el servicio real**: sin ella, los datos se cargan a mano.

![Proceso 8: Pago informado y confirmación](bpmn/08_pago_informado.svg)

<sub>[Archivo editable](bpmn/08_pago_informado.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Subir el comprobante | Vecino, o el administrador por él | R11 | Informar un pago |
| Leerlo y proponer los datos | Sistema | R11, D-164 | Informar un pago |
| Corregir los datos y repartir entre unidades | Vecino | R11 | Informar un pago |
| Frenar la operación repetida | Sistema | R11, D-163, D-165 | Informar un pago |
| Confirmar | Administrador | R04, R05, D-166 | Pagos |
| Rechazar con motivo | Administrador | R11 | Pagos |

## 9 · Revertir o reimputar un pago

Son las dos correcciones de un pago ya confirmado. Ninguna borra el pago original.

![Proceso 9: Revertir o reimputar un pago](bpmn/09_revertir_o_reimputar.svg)

<sub>[Archivo editable](bpmn/09_revertir_o_reimputar.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Revertir, si el banco lo devolvió | Super admin o administrador principal | R18, D-163 | Pagos |
| Reimputar, si fue a otra unidad | Super admin o administrador principal | R25 | Pagos |

## 10 · Morosidad

La lista se calcula en el momento, desde la cuenta corriente. No escribe nada.

![Proceso 10: Morosidad](bpmn/10_morosidad.svg)

<sub>[Archivo editable](bpmn/10_morosidad.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Ver la lista | Todo el personal y el consejo | R20, R30 | Morosidad |
| Exportar a Excel | Super admin, administradores y contador | R20, D-167 | Morosidad |

## 11 · Corregir lo ya emitido

Cuando se cobró o se migró **de menos**, se agrega una deuda nueva que vence ese mismo día. Si se cobró de más, la corrección existe sólo en la API: **todavía no tiene pantalla**.

![Proceso 11: Corregir lo ya emitido](bpmn/11_corregir_lo_emitido.svg)

<sub>[Archivo editable](bpmn/11_corregir_lo_emitido.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Registrar un cargo cobrado de menos | Super admin o administrador principal | R08, D-161 | Liquidación emitida |
| Ajustar el saldo inicial | Super admin o administrador principal | R09, D-156 | Ajustar saldo inicial |

## 12 · Conciliación con el extracto bancario

> **Planificado, cambio 9. No existe todavía en el sistema.**

El sistema va a sugerir, nunca a confirmar solo. Falta conocer los formatos de los bancos (P9).

![Proceso 12: Conciliación con el extracto bancario](bpmn/12_extracto_bancario.svg)

<sub>[Archivo editable](bpmn/12_extracto_bancario.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Subir el extracto | Administrador | R11 | No existe todavía |
| Comparar y sugerir la unidad | Sistema | R19 | No existe todavía |
| Confirmar cada pago | Administrador | R19 | No existe todavía |

## 13 · Condonación, gestión judicial y libre deuda

> **Planificado, cambio 10b. No existe todavía en el sistema.**

Condonar (R29) y marcar en gestión judicial (R31) son propuestas sin validar. Falta decidir si el consejo aprueba una condonación (P20) y el plazo del libre deuda (P14).

![Proceso 13: Condonación, gestión judicial y libre deuda](bpmn/13_condonacion_y_libre_deuda.svg)

<sub>[Archivo editable](bpmn/13_condonacion_y_libre_deuda.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Condonar un recargo con motivo | Super admin o administrador principal | R29, propuesta | No existe todavía |
| Marcar en gestión judicial | A definir | R31, propuesta | No existe todavía |
| Generar y firmar el libre deuda | Administrador | R21 | No existe todavía |

## 14 · Avisos por email

> **Planificado, cambio 13. No existe todavía en el sistema.**

Un aviso antes del vencimiento y otro por mora. El día hábil (R27) y los contactos que rebotan (R28) son propuestas.

![Proceso 14: Avisos por email](bpmn/14_avisos_por_email.svg)

<sub>[Archivo editable](bpmn/14_avisos_por_email.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Buscar a quién avisar | Sistema | R27, propuesta | No existe todavía |
| Enviar una sola vez | Sistema | R27, propuesta | No existe todavía |
| Corregir el contacto | Administrador | R28, propuesta | No existe todavía |

## 15 · Lectura automática de facturas

> **Planificado, cambio 14. No existe todavía en el sistema.**

Hoy los gastos se cargan a mano. Los datos leídos siempre los va a revisar una persona.

![Proceso 15: Lectura automática de facturas](bpmn/15_lectura_de_facturas.svg)

<sub>[Archivo editable](bpmn/15_lectura_de_facturas.bpmn)</sub>

| Paso | Quién | Regla o decisión | Pantalla |
|---|---|---|---|
| Leer el QR | Sistema | R12 | No existe todavía |
| Sugerir concepto, categoría y grupo | Sistema | R12, R16 | No existe todavía |
| Avisar un monto fuera de lo común | Sistema | R23 | No existe todavía |
| Revisar y confirmar | Administrador | R12 | No existe todavía |

## Lo que no está dibujado

- **Cambio de titular** (R32, cambio 4d): faltan dos decisiones (P51 y P52), así que todavía no hay proceso.
- **Tareas técnicas**, como respaldos y restauración: están en [19_operacion.md](19_operacion.md).
