# Manual de reglas de negocio para verificar con inmobiliarias y administradores

> **Versión inicial, 25/12/2026.** Para revisar con quienes administran edificios en propiedad
> horizontal. No hace falta conocer el sistema ni saber de computación.

## Para qué sirve este documento

PropTech es un sistema para liquidar y cobrar expensas. Antes de usarlo con un edificio real queremos
saber si hace las cuentas **como se hacen en la práctica**. Este manual cuenta, en castellano simple, cada
regla que el sistema aplica con la plata y pregunta si ustedes trabajan igual.

**Cómo se usa**

1. Lean cada punto con su ejemplo. Son números inventados, calculados con las mismas cuentas del sistema.
2. Marquen una casilla: *lo hacemos igual*, *lo hacemos distinto* o *no nos pasa*.
3. Si lo hacen distinto, escriban cómo. Un "depende del reglamento" también sirve.
4. Si no tienen tiempo para todo, vayan a la [lista corta](#la-lista-corta-si-sólo-hay-media-hora).

**Qué quiere decir cada color**

| Marca | Significado |
|---|---|
| 🟢 Funciona hoy | El sistema ya lo hace así |
| 🟡 Funciona hoy, con un valor a validar | El sistema lo hace, pero el número o el criterio lo elegimos nosotros y todavía no lo revisó nadie del oficio |
| 🔵 Propuesta | Está pensado, no está construido. Es el mejor momento para opinar |
| 🔴 Falta decidir | No hay una respuesta. Necesitamos la de ustedes |

> **Aviso.** Este documento describe cómo calcula un programa. No es asesoramiento legal ni contable: lo que
> toca leyes o impuestos hay que confirmarlo con un abogado o un contador.

## El mes de un vistazo

```mermaid
flowchart LR
    G["Cargar gastos<br/>y cargos"] --> P["Ver la cuenta<br/>antes de emitir"]
    P --> E["Emitir:<br/>cada unidad<br/>tiene su deuda"]
    E --> D["Distribuir"]
    D --> I["El vecino<br/>informa su pago"]
    I --> C["El administrador<br/>confirma"]
    C --> M["Ver quién<br/>quedó debiendo"]
    M --> G
```

## Un edificio de ejemplo, de punta a punta

Un edificio de cuatro unidades. En noviembre gastó $ 100.000 en limpieza, con una nota de crédito de
$ 10.000; $ 40.000 en el ascensor, que sólo pagan los dos pisos de arriba; y $ 50.000 en pintura,
aprobada como gasto extraordinario. Tiene un fondo de reserva del 5 %. A la 1B se le cobra además una multa
de $ 5.000.

| Unidad | Coeficiente | Limpieza ($ 90.000) | Ascensor ($ 40.000) | Ordinaria | Fondo 5 % | Extraordinaria (pintura) | Multa | **Total** |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 1A | 30 % | 27.000 | no paga | 27.000 | 1.350 | 15.000 | | **43.350** |
| 1B | 30 % | 27.000 | no paga | 27.000 | 1.350 | 15.000 | 5.000 | **48.350** |
| 2A | 25 % | 22.500 | 25.000 | 47.500 | 2.375 | 12.500 | | **62.375** |
| 2B | 15 % | 13.500 | 15.000 | 28.500 | 1.425 | 7.500 | | **37.425** |
| **Total** | 100 % | 90.000 | 40.000 | 130.000 | 6.500 | 50.000 | 5.000 | **191.500** |

![Cuánto paga cada unidad y por qué concepto](imagenes/grafico_reparto.svg)

Así se ve en el sistema antes de emitir:

![Pantalla de la preliquidación de noviembre](imagenes/preliquidacion.png)

---

## A · El edificio y el reparto

### Punto 1 · Cada unidad paga según su coeficiente

**🟢 Funciona hoy**

Los gastos de todos se reparten según el coeficiente de cada unidad. La suma tiene que dar 100 %. Se tolera una diferencia mínima, de 0,01 puntos porcentuales para arriba o para abajo; fuera de eso **el sistema no deja emitir** hasta corregir.

> **Ejemplo.** Si los coeficientes suman 99,99 %, avisa y reparte igual, sin perder un centavo. Si suman 99,98 %, no deja emitir.

**Para verificar**: ¿Los coeficientes de sus edificios suman exactamente 100 %? ¿Qué hacen cuando no suman?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R01, P42</sub>

### Punto 2 · Gastos que pagan sólo algunas unidades

**🟢 Funciona hoy**

Se arma un **grupo de reparto** con las unidades que pagan ese gasto. El grupo reparte por coeficiente, por superficie o en partes iguales. Si reparte por coeficiente, hay dos maneras: usar el coeficiente general ajustado a las del grupo, o cargar uno propio que fije el reglamento.

> **Ejemplo.** El ascensor del edificio de arriba lo pagan la 2A (25 %) y la 2B (15 %). Juntas tienen 40 %, así que la 2A paga 25 de cada 40 pesos ($ 25.000) y la 2B, 15 de cada 40 ($ 15.000).

**Para verificar**: ¿Qué gastos no pagan todos? ¿Sus reglamentos traen porcentajes propios para cocheras o ascensor?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R01</sub>

### Punto 3 · Qué pasa con el centavo que sobra

**🟡 Funciona hoy, con un valor a validar**

Cuando la división no da exacta, el sistema reparte los centavos que faltan de a uno, empezando por las unidades a las que se les recortó más. Si empatan, va primero la unidad que está antes en el orden (1A, 1B, 2A…). **La suma siempre da el gasto exacto.**

> **Ejemplo.** $ 1.000 entre tres unidades iguales: la 1A paga $ 333,34, la 1B $ 333,33 y la 1C $ 333,33.

**Para verificar**: En su planilla, ¿a quién le toca el centavo que sobra? ¿O redondean a pesos enteros?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R07, P57</sub>

### Punto 4 · Fondo de reserva

**🟢 Funciona hoy**

Es un porcentaje que elige cada edificio. Se calcula sobre la parte **ordinaria** de cada unidad, sin contar multas, intereses ni extraordinarias, y aparece como una línea aparte. De fábrica viene en 0 %.

> **Ejemplo.** Ordinaria de $ 40.000, fondo del 5 % y una multa de $ 5.000: paga $ 40.000 + $ 2.000 + $ 5.000 = $ 47.000. El fondo no se calcula sobre la multa.

**Para verificar**: ¿Usan fondo de reserva? ¿Qué porcentaje? ¿Sobre qué base lo calculan?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R15, R13</sub>

### Punto 5 · Ordinaria y extraordinaria

**🟢 Funciona hoy**

Cada gasto se marca como ordinario o extraordinario. La expensa los muestra en dos bloques con su subtotal. De cada unidad salen dos PDF: el completo, para el propietario, y uno sin la extraordinaria, para el inquilino.

> **Ejemplo.** Limpieza y ascensor son ordinarios. La pintura del frente aprobada en asamblea es extraordinaria.

**Para verificar**: ¿Los separan así? ¿Al inquilino le muestran sólo la ordinaria?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R13, D-106</sub>

### Punto 6 · Los rubros de gasto

**🟢 Funciona hoy**

Cada gasto lleva un rubro. De fábrica vienen nueve: encargado y cargas sociales, seguridad, limpieza, ascensor, mantenimiento, servicios, seguros, administración y varios. Se pueden agregar, renombrar, ordenar y desactivar; no se borran, para no perder la historia. Un rubro se puede marcar como **obligatorio cada mes** y el sistema avisa si falta.

> **Ejemplo.** Si "Seguros" es obligatorio y en diciembre nadie cargó la póliza, aparece un aviso antes de emitir. Es un aviso: se puede emitir igual.

**Para verificar**: ¿Falta algún rubro que usen siempre? ¿Cuáles no pueden faltar ningún mes?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R16, R34</sub>

---

## B · Gastos y cargos

### Punto 7 · Un gasto no entra solo en la liquidación

**🟢 Funciona hoy**

El gasto se carga en borrador y alguien lo tiene que **aprobar**. Sólo los aprobados se cobran. Una vez aprobado no se modifica: si cambió, se corrige con una nota de crédito o con otro gasto.

**Para verificar**: ¿Quién aprueba los gastos en su administración? ¿Es la misma persona que los carga?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R12</sub>

### Punto 8 · La misma factura no se carga dos veces

**🟢 Funciona hoy**

El sistema compara CUIT, punto de venta, tipo y número. Si la factura ya está en el edificio, no la deja guardar. Si está a nombre de otro CUIT, avisa y deja seguir.

**Para verificar**: ¿Les pasó cargar una factura dos veces? ¿Aceptan facturas que no están a nombre del consorcio?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R12</sub>

### Punto 9 · Un gasto que llega tarde

**🟢 Funciona hoy**

Si el mes ya se emitió, el gasto se cobra en el **primer mes sin emitir** y queda anotado de qué mes era. Nunca se reabre un mes ya emitido.

> **Ejemplo.** La factura de luz de noviembre llega en diciembre, con noviembre emitido: se cobra en diciembre y dice "es de noviembre".

**Para verificar**: ¿Hacen lo mismo? ¿O a veces rehacen el mes?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: D-141, D-168</sub>

### Punto 10 · Notas de crédito

**🟡 Funciona hoy, con un valor a validar**

Se cargan unidas a la factura que corrigen, no pueden superar su importe y bajan lo que se reparte. Si la factura ya se cobró, descuentan en el mes en que se cargan.

> **Ejemplo.** Factura de limpieza de $ 100.000 y nota de crédito de $ 10.000: se reparten $ 90.000.

**Para verificar**: ¿Así las aplican? ¿Alguna vez una nota de crédito superó los gastos de ese mes?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R22, P25</sub>

### Punto 11 · El IVA de las facturas

**🔵 Criterio propuesto, a confirmar con un contador**

El gasto se carga por el **total de la factura, con IVA incluido**, porque el consorcio en general no lo descuenta.

> **Ejemplo.** Una factura de $ 100.000 más $ 21.000 de IVA se carga por $ 121.000.

**Para verificar**: ¿Todos sus consorcios cargan el total con IVA? ¿Tienen alguno responsable inscripto?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R12, P17</sub>

### Punto 12 · Lo que paga una sola unidad

**🟢 Funciona hoy**

Una multa, el uso del SUM, un consumo o un arreglo se cargan como **cargo particular**. Lo paga sólo esa unidad, no cambia lo que pagan las demás y va dentro de la parte ordinaria. Se cargan de a uno o con una planilla.

> **Ejemplo.** La 1B paga $ 5.000 de multa. A las otras tres no les cambia nada.

**Para verificar**: ¿Qué cargos de este tipo cobran? ¿Alguno se repite todos los meses, como un canon por cochera?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R14</sub>

---

## C · Liquidar y emitir

### Punto 13 · Primero se mira, después se emite

**🟢 Funciona hoy**

El sistema muestra cuánto pagaría cada unidad **sin guardar nada**. Al emitir, cada unidad queda con su deuda y los importes ya no cambian, aunque después se modifique un gasto o la configuración. Si algo cambió entre que la miraron y que la emitieron, el sistema frena y pide revisar de nuevo.

**Para verificar**: ¿Quién revisa la liquidación antes de mandarla? ¿La ve el consejo antes o después?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R17, R34</sub>

### Punto 14 · Lo que frena la emisión

**🟢 Funciona hoy**

Hay tres niveles:

| Nivel | Qué pasa | Cuándo |
|---|---|---|
| **No se puede emitir** | Hay que corregirlo | Faltan confirmar los saldos de arranque · los coeficientes no suman 100 % · un grupo da negativo · está puesto el doble vencimiento, que todavía no tiene su cálculo |
| **Frena, pero se puede aceptar** | Lo acepta el super admin o el administrador principal, y queda registrado | Hay facturas leídas con dudas |
| **Sólo avisa** | Se puede emitir igual | Hay facturas sin leer · falta un gasto obligatorio · hay pagos sin confirmar |

**Para verificar**: ¿Agregarían algún control? ¿Alguno de los que sólo avisan debería frenar?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R34, P25</sub>

### Punto 15 · Los meses van en orden

**🟢 Funciona hoy**

No se puede emitir diciembre si noviembre no está emitido. La única excepción es el primer mes del edificio en el sistema.

**Para verificar**: ¿Alguna vez necesitaron emitir un mes con el anterior pendiente?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R40</sub>

### Punto 16 · Emitir por error

**🟢 Funciona hoy**

Mientras no se haya **distribuido**, la liquidación se puede anular con un motivo: la deuda vuelve a como estaba y se puede emitir de nuevo. Después de distribuirla ya no se anula: se corrige con un movimiento nuevo. Tampoco se anula si el mes siguiente ya se emitió.

**Para verificar**: Cuando ya mandaron las expensas y encuentran un error, ¿qué hacen: rehacen o ajustan el mes siguiente?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R17, R08</sub>

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Emitida: emitir
    Emitida --> Distribuida: distribuir
    Emitida --> Anulada: anular con motivo
    Anulada --> [*]: el mes se puede emitir de nuevo
    Distribuida --> [*]: sólo se corrige con un movimiento nuevo
```

---

## D · Vencimiento e intereses

### Punto 17 · El vencimiento

**🟡 Funciona hoy, con un valor a validar**

Cada edificio elige un día fijo, del 1 al 28. De fábrica es el **10**. Al emitir se puede correr ese mes en particular.

**Para verificar**: ¿Qué día vencen sus expensas? ¿Es igual en todos los edificios?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: D-100, P42</sub>

### Punto 18 · Primer y segundo vencimiento

**🔴 Falta decidir**

La configuración permite elegir doble vencimiento con un recargo, pero **falta definir cómo se calcula** y cómo se combina con el interés por día. Por eso hoy, si un edificio lo elige, el sistema no deja emitir.

**Para verificar**: ¿Usan primer y segundo vencimiento? ¿Qué recargo cobran? Después del segundo, ¿corre además un interés por día?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R26, P19, P59</sub>

### Punto 19 · Vencimiento en feriado o fin de semana

**🔵 Propuesta: todavía no está construida**

Correr el vencimiento al siguiente día hábil y contar los intereses desde ahí. Hoy el sistema no lo corre solo.

**Para verificar**: ¿Lo corren al día hábil siguiente? ¿Tienen en cuenta los feriados provinciales?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R35</sub>

### Punto 20 · El interés por pagar tarde

**🟡 Funciona hoy, con un valor a validar**

De fábrica: **3 % mensual**, sin días de gracia, contado por día de atraso (3 % dividido 30 días). Es siempre interés **simple**: nunca se cobra interés sobre interés. Cada edificio puede cambiar la tasa, los días de gracia y elegir entre dos formas:

| Forma | Debe $ 80.000 que vencieron el 10/09, y sigue sin pagar al 30/09 |
|---|---|
| Por día de atraso (la de fábrica) | 20 días al 0,1 % diario: **$ 1.600** |
| Mes entero | Se cobra el mes completo: **$ 2.400** |

![Cómo corre el interés por día](imagenes/grafico_interes.svg)

> **Ejemplo.** En el mismo caso, si el 20/09 paga $ 30.000 de capital: 10 días sobre $ 80.000 y 10 días sobre $ 50.000. El interés es $ 1.300.

**Para verificar**: ¿Qué tasa cobran hoy? ¿La cambian seguido? ¿Dan días de gracia? ¿Cobran por día o por mes entero?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R03, P42</sub>

### Punto 21 · Hasta qué día se cuenta el interés

**🟡 Funciona hoy, con un valor a validar**

Cada liquidación cobra el interés corrido hasta el **último día del mes anterior**. Lo que corre después va en la siguiente.

> **Ejemplo.** La liquidación de octubre cobra el interés corrido hasta el 30 de septiembre.

**Para verificar**: ¿Ustedes cortan a fin de mes, el día que emiten u otro día?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R03, P58</sub>

### Punto 22 · Una tasa distinta para la extraordinaria

**🔵 Propuesta: todavía no está construida**

Poder fijar para las cuotas de una obra una tasa distinta de la común. Hoy se usa la misma.

**Para verificar**: ¿Alguna asamblea les pidió otra tasa para una obra?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R36</sub>

### Punto 23 · Descuento por pagar a término

**🔵 Propuesta: todavía no está construida**

Descontar un porcentaje sólo de la ordinaria, a quien paga todo lo del mes hasta el día límite y no debe meses anteriores. Nunca sobre multas ni intereses.

**Para verificar**: ¿Hacen descuento por pronto pago? ¿De cuánto? ¿También sobre el fondo de reserva?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R37, P27, P28</sub>

---

## E · Pagos

### Punto 24 · Cómo entra un pago

**🟢 Funciona hoy**

El vecino transfiere **a la cuenta del consorcio**, como siempre. Después sube el comprobante y el sistema intenta leer los datos para que no los escriba. El pago queda *informado* y **no baja la deuda** hasta que el administrador lo confirma. La plata nunca pasa por una cuenta de PropTech.

**Para verificar**: ¿Cómo les avisan hoy de un pago? ¿Reciben efectivo o cheques? ¿Cómo los anotan?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R11, D-005</sub>

![Bandeja de pagos del administrador](imagenes/pagos.png)

### Punto 25 · La fecha que vale es la de la transferencia

**🟡 Funciona hoy, con un valor a validar**

Si el vecino transfirió el 5 y el administrador confirmó el 12, el pago cuenta desde el **5**. Si en el medio se emitió y se le cobró interés de más, el sistema se lo devuelve solo como crédito.

**Para verificar**: ¿Toman la fecha de la transferencia o la fecha en que lo registran?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R11, D-166</sub>

### Punto 26 · El mismo comprobante dos veces

**🟢 Funciona hoy**

No se acepta el mismo número de operación del mismo banco dos veces en un edificio. Un pago rechazado libera el número para volver a informarlo.

**Para verificar**: ¿Les pasó que presenten el mismo comprobante para dos unidades?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R11, D-163</sub>

### Punto 27 · Qué se paga primero cuando no alcanza

**🟡 Funciona hoy, con un valor a validar**

Primero el mes más viejo. Dentro de cada mes, en este orden:

![Orden en que se aplica un pago](imagenes/grafico_orden_de_pago.svg)

> **Ejemplo.** Debe agosto ($ 80.000 más $ 4.000 de interés) y septiembre ($ 85.000), y paga $ 100.000. Se aplican $ 4.000 al interés de agosto, $ 80.000 a agosto y $ 16.000 a septiembre. Queda debiendo $ 69.000.

**Para verificar**: ¿Aplican primero el interés o el capital? ¿El fondo de reserva va antes o después de la ordinaria? ¿El vecino puede elegir qué mes paga?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R04, R15, P60</sub>

### Punto 28 · Si paga de más

**🟢 Funciona hoy**

Lo que sobra queda como saldo a favor y se descuenta de la liquidación siguiente.

**Para verificar**: ¿Alguna vez devuelven la plata en lugar de dejarla a favor?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R05</sub>

### Punto 29 · Un pago que el banco devuelve

**🟢 Funciona hoy**

El pago se marca como *revertido* con su motivo. La deuda vuelve, con interés **desde el vencimiento original**, como si nunca hubiera pagado. El pago no se borra: queda en la historia.

**Para verificar**: Con un cheque rechazado, ¿cobran el interés desde el vencimiento? ¿Le suman el gasto del banco?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R18, D-163</sub>

### Punto 30 · Un pago cargado en otra unidad

**🟢 Funciona hoy**

Se pasa de una unidad a la otra en un solo paso, con motivo. En la unidad correcta vale desde la fecha de la transferencia.

**Para verificar**: ¿Con qué frecuencia les pasa? ¿Quién lo puede corregir?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R25</sub>

### Punto 31 · Cruzar los pagos con el banco

**🔵 Propuesta: todavía no está construida**

Subir el extracto y que el sistema marque qué pagos informados aparecen en el banco y qué depósitos no tienen dueño. **Sugiere, nunca confirma solo.**

**Para verificar**: ¿Qué bancos usan sus consorcios? ¿El extracto trae el CBU o el nombre de quien transfirió? ¿Nos pueden mostrar uno con los datos tapados?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R19, P9, P30</sub>

---

## F · Quién debe

### Punto 32 · Cuándo alguien es moroso crítico

**🟢 Funciona hoy**

Cuando debe **dos o más liquidaciones vencidas**, sin importar el monto. No cuentan los que deben sólo intereses, ni las deudas chicas del punto siguiente.

> **Ejemplo.** Debe agosto y septiembre: es moroso crítico. Debe sólo septiembre: tiene deuda vencida, pero no es crítico.

**Para verificar**: ¿A partir de cuántos meses lo consideran moroso serio? ¿Qué hacen en ese momento?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R20, D-143</sub>

### Punto 33 · Deudas chicas

**🟡 Funciona hoy, con un valor a validar**

Si el total vencido es menor a **$ 500**, no se reclama. La deuda sigue y suma interés, pero la unidad no aparece como morosa crítica. El monto se puede cambiar por edificio.

**Para verificar**: ¿Desde qué monto reclaman? ¿$ 500 tiene sentido hoy?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R30, P42</sub>

```mermaid
flowchart TD
    A["¿Tiene deuda vencida?"] -->|No| B["Sin deuda vencida"]
    A -->|Sí| C["¿Es menor a $ 500?"]
    C -->|Sí| D["Bajo el umbral"]
    C -->|No| E["¿Es sólo interés?"]
    E -->|Sí| F["Deuda de intereses"]
    E -->|No| G["¿Debe dos o más<br/>liquidaciones?"]
    G -->|Sí| H["Moroso crítico"]
    G -->|No| I["Con deuda vencida"]
```

### Punto 34 · Perdonar un interés

**🔴 Falta decidir**

La idea es no borrar el interés, sino anotar un crédito que lo compensa, con su motivo a la vista del vecino y del consejo. **Falta decidir** si por encima de cierto monto tiene que aprobarlo el consejo. Todavía no está construido.

**Para verificar**: ¿Perdonan intereses? ¿Quién lo autoriza? ¿Desde qué monto consultan al consejo?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R29, P20</sub>

### Punto 35 · Deudas en juicio

**🔵 Propuesta: todavía no está construida**

Marcar la unidad *en gestión judicial*: deja de recibir recordatorios y de figurar como morosa crítica.

**Para verificar**: ¿Cuándo pasan una deuda al abogado? ¿Le siguen mandando avisos al vecino?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R31</sub>

### Punto 36 · Deuda que no se va a cobrar

**🔵 Propuesta: todavía no está construida**

Darla de baja con un motivo y un respaldo, como un acta de asamblea, sin borrar la historia.

**Para verificar**: ¿Lo hicieron alguna vez? ¿Qué papel guardan?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R41</sub>

### Punto 37 · Libre deuda

**🔴 Falta decidir**

El contenido está definido: saldo a una fecha, calculado desde la cuenta, con los pagos sin confirmar listados aparte. Todavía no está construido y **falta saber** en cuántos días se entrega, y si un pago hecho antes de la fecha pero confirmado después entra en el saldo.

**Para verificar**: ¿En cuántos días lo entregan? ¿Lo cobran? ¿Quién lo firma? ¿Qué pide el escribano?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R21, P14, P32</sub>

### Punto 38 · Cuando se vende la unidad

**🔵 Propuesta: todavía no está construida**

Que el administrador elija en cada venta: la expensa del mes la paga entera la unidad o se divide por días; y la deuda anterior la hereda el comprador o queda a nombre del vendedor. El criterio de fábrica sería que la deuda sigue a la unidad, y eso **falta confirmarlo con un abogado**.

**Para verificar**: ¿Cómo lo resuelven hoy? Si la deuda queda a nombre del vendedor, ¿sigue sumando interés?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R32, P51, P52</sub>

---

## G · Correcciones, arranque y permisos

### Punto 39 · Nada se borra

**🟢 Funciona hoy**

Un movimiento de la cuenta nunca se edita ni se elimina. Todo error se corrige con otro movimiento que dice quién, cuándo y por qué. Si a una unidad se le cobró de menos, se agrega una deuda nueva por la diferencia, que vence ese mismo día.

**Para verificar**: ¿Les sirve ver la historia completa? ¿Hay algún caso en que necesiten borrar de verdad?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R08</sub>

### Punto 40 · Traer un edificio que ya venía funcionando

**🟡 Funciona hoy, con un valor a validar**

Se sube una planilla con las unidades y lo que debe cada una. El sistema lo compara **unidad por unidad** con el listado del administrador anterior, aunque el total dé igual. El interés que ya venía calculado entra tal cual y no vuelve a generar interés.

> **Ejemplo.** La 1A tiene $ 10.000 de más y la 2A $ 10.000 de menos. El total coincide, pero el sistema muestra las dos diferencias.

**Para verificar**: Cuando toman un edificio, ¿qué les entrega el administrador anterior? ¿Deuda por mes o un solo total? ¿Interés separado?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R09, P42</sub>

### Punto 41 · Quién puede hacer qué

**🟢 Funciona hoy**

| Perfil | Carga y emite | Confirma pagos | Anula y corrige | Crea edificios e invita gente |
|---|:-:|:-:|:-:|:-:|
| Super admin (dueño de la administración) | Sí | Sí | Sí | Sí |
| Administrador principal (todos los edificios) | Sí | Sí | Sí | No |
| Administrador de un edificio | Sí | Sí | No | No |
| Contador, auxiliar y consejo | No, sólo miran | No | No | No |
| Vecino | No | Informa los suyos | No | No |

**Para verificar**: ¿Se parece a cómo se reparten el trabajo? ¿Qué debería ver el consejo?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R10, D-106</sub>

### Punto 42 · Ingresos del consorcio

**🔴 Falta decidir**

Alquiler de una cochera común o de la terraza para una antena. La idea es que bajen los gastos ordinarios del mes. Hoy el sistema **no registra ingresos** y falta decidir qué pasa si superan a los gastos.

**Para verificar**: ¿Tienen consorcios con ingresos? Si sobran, ¿pasan al mes siguiente o van al fondo?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R38, P15</sub>

### Punto 43 · Unidades del propio consorcio

**🔴 Falta decidir**

La portería o un departamento del consorcio. La idea es que no generen intereses. **Falta decidir** quién paga su parte.

**Para verificar**: ¿Se reparte entre las demás o la paga el consorcio como un gasto?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R39, P16</sub>

### Punto 44 · Avisos por email

**🔵 Propuesta: todavía no está construida**

Un aviso antes del vencimiento y otro si quedó debiendo, una sola vez cada uno, en día hábil. Hoy el sistema no manda avisos de expensas.

**Para verificar**: ¿Cuántos días antes avisan? ¿Por email, WhatsApp o papel? Si el vecino ya informó el pago y falta confirmarlo, ¿le mandan igual el aviso de mora?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R27, R28, P41</sub>

### Punto 45 · Una factura con un monto raro

**🔵 Propuesta: todavía no está construida**

Cuando el sistema lea las facturas solo, va a comparar el monto con el promedio de los últimos 6 meses de ese proveedor en el edificio. Si es más del doble o menos de la mitad, pide que alguien lo revise antes de aprobarlo.

**Ejemplo**: el ascensor viene costando $ 40.000 por mes. Una factura de $ 85.000 o de $ 15.000 pide revisión; una de $ 60.000 pasa sin aviso. Un proveedor nuevo no se marca, porque no hay con qué comparar.

**Para verificar**: ¿El doble y la mitad les parecen buenos límites, con los aumentos de hoy? ¿Seis meses es mucho o poco?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R23</sub>

### Punto 46 · La deuda vieja en la expensa nueva

**🟢 Funciona hoy**

La deuda de meses anteriores se muestra aparte, como "saldo anterior". No se vuelve a cobrar: sigue siendo la deuda del mes en que nació. Si el vecino tiene saldo a favor, no se mezcla en ese mismo número.

**Ejemplo**: una unidad debe $ 50.000 de marzo y la expensa de abril es de $ 60.000. Debe $ 110.000 en total: $ 50.000 de saldo anterior y $ 60.000 de abril, sin contar intereses.

**Para verificar**: ¿Muestran la deuda vieja aparte, o la suman al total del mes?

| ☐ Lo hacemos igual | ☐ Lo hacemos distinto | ☐ No nos pasa |
|---|---|---|
| Comentario: | | |

<sub>Referencia interna: R06</sub>

---

## La lista corta: si sólo hay media hora

Estas diez preguntas son las que más cambian los números.


| N.º | Pregunta | Punto | Respuesta |
|---|---|---|---|
| 1 | ¿Qué tasa de interés cobran, y es por día o por mes entero? | 20 | |
| 2 | ¿Hasta qué día cuentan el interés en cada liquidación? | 21 | |
| 3 | ¿Usan primer y segundo vencimiento? ¿Con qué recargo? | 18 | |
| 4 | Si un pago no alcanza, ¿qué se cubre primero? ¿Y el fondo de reserva? | 27 | |
| 5 | ¿A qué unidad va el centavo que sobra? | 3 | |
| 6 | ¿Desde qué monto reclaman una deuda? | 33 | |
| 7 | ¿Los gastos se cargan con el IVA incluido? | 11 | |
| 8 | ¿Quién autoriza perdonar un interés? | 34 | |
| 9 | ¿En cuántos días entregan un libre deuda? | 37 | |
| 10 | ¿Qué trae el extracto de su banco? | 31 | |

## Los valores que trae de fábrica

Cada edificio puede cambiarlos. Cada cambio de intereses, fondo o vencimiento guarda desde qué fecha rige, y
lo que ya se emitió no cambia.

| Valor | De fábrica | ¿Qué usarían ustedes? |
|---|---|---|
| Interés mensual | 3,00 %, simple | |
| Días de gracia | 0 | |
| Forma de cálculo | Por día de atraso | |
| Fondo de reserva | 0,00 % | |
| Día de vencimiento | 10, único | |
| Deuda chica que no se reclama | Menos de $ 500 | |
| Tipos de unidad | Departamento, cochera, baulera y local | |

## Hoja de cierre de la reunión

| Dato | |
|---|---|
| Inmobiliaria o administración | |
| Quién respondió y qué función tiene | |
| Cuántos edificios y unidades administra | |
| Con qué sistema o planilla liquida hoy | |
| Fecha | |
| ¿Podemos comparar una liquidación ya hecha, con los datos personales tapados? | ☐ Sí ☐ No |
| Lo que más le molesta de su forma actual de liquidar | |
| Algo que no preguntamos y deberíamos | |

> **Para quien toma la encuesta.** Las copias completas tienen datos de personas y empresas: se guardan aparte y
> **no se suben al repositorio**, que es público.

## Qué hacemos con las respuestas (uso interno)

1. Cada respuesta que confirma o cambia una regla se escribe como una decisión nueva en
   [09_decisiones_y_supuestos.md](09_decisiones_y_supuestos.md), con su fecha.
2. La pregunta que se contestó sale de [10_preguntas_abiertas.md](10_preguntas_abiertas.md).
3. La regla se corrige en [05_reglas_de_negocio.md](05_reglas_de_negocio.md), que es la fuente. **Este manual es
   su versión para conversar**: si los dos dicen algo distinto, vale el 05 y hay que corregir éste.
4. Los intereses, la cuenta corriente y los pagos son dominio crítico: ningún cambio se programa sin la
   aprobación escrita que pide el proyecto (D-094, D-111).

La validación con un administrador o contador es la pregunta **P42**, y tiene que estar cerrada antes del
edificio piloto.
