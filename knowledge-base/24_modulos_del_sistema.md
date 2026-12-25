# Módulos del sistema

Qué hace cada parte del sistema, para qué persona, con qué pantallas, historias, reglas y procesos. Es la vista
**funcional**. Para saber en qué archivo está cada cosa, ver [20_mapa_del_codigo.md](20_mapa_del_codigo.md); para las
fronteras técnicas, [08_arquitectura_propuesta.md](08_arquitectura_propuesta.md). Si un módulo cambia, este archivo
**se reescribe** en el mismo cambio.

## El mapa

```mermaid
flowchart TB
    subgraph W["Lo que se ve: la web"]
        direction LR
        W1["Administración<br/>del edificio"]
        W2["Mis pagos<br/>del vecino"]
    end
    subgraph N["El núcleo"]
        direction TB
        AC["Acceso<br/>quién sos y qué podés hacer"]
        CO["Complejos<br/>edificios, unidades, grupos"]
        IM["Importación<br/>padrón y saldos desde Excel"]
        GA["Gastos<br/>facturas, notas y cargos"]
        LI["Liquidación<br/>calcular, emitir, PDF"]
        CC["Cuenta corriente<br/>el libro de cada unidad"]
        PA["Pagos<br/>informar y confirmar"]
    end
    subgraph F["Lo que falta"]
        direction LR
        PO["Políticas<br/>reglas propias del edificio"]
        AV["Avisos<br/>emails"]
    end
    W1 --> AC
    W2 --> AC
    AC --> CO
    IM --> CO
    IM --> CC
    GA --> LI
    CO --> LI
    LI --> CC
    PA --> CC
    PO -.-> LI
    AV -.-> CC
    style F stroke-dasharray: 5 5
```

Las flechas muestran quién le pasa información a quién en el uso del sistema, no las dependencias del código. Las
punteadas son módulos que **todavía no existen**.

## En una tabla

| Módulo | Para qué sirve | Estado | Procesos |
|---|---|---|---|
| [Acceso](#acceso) | Saber quién entra y qué puede hacer | Construido | 1 |
| [Complejos](#complejos) | Describir el edificio y sus reglas | Construido | 2 |
| [Importación](#importación) | Traer un edificio que ya funcionaba | Construido | 3 |
| [Gastos](#gastos) | Anotar lo que se gastó y lo que paga una sola unidad | Construido, sin lectura de facturas | 4, 5 y 15 |
| [Liquidación](#liquidación) | Calcular y emitir lo que paga cada unidad | Construido | 6 y 7 |
| [Cuenta corriente](#cuenta-corriente) | Llevar la deuda de cada unidad | Construido en parte | 10, 11 y 13 |
| [Pagos](#pagos) | Recibir y confirmar los pagos | Construido, sin extracto bancario | 8, 9 y 12 |
| [Compartido](#compartido) | Las piezas que usan todos | Construido | No tiene |
| [Políticas](#políticas) | Reglas propias de cada edificio | No existe | No tiene |
| [Avisos](#avisos) | Emails de vencimiento y mora | No existe | 14 |

---

## Acceso

**Para qué**: que cada persona entre con su cuenta y vea sólo lo suyo.

- Clerk comprueba la identidad. **Qué puede hacer cada uno lo decide PropTech**, con el perfil y el alcance
  guardados en su base.
- Hay dos barreras: una administración nunca ve datos de otra, y dentro de ella cada persona ve sólo sus edificios
  o sus unidades.
- Guarda un registro de las acciones sensibles, que no se puede modificar.

| | |
|---|---|
| Quién lo usa | El super admin para invitar; todos para entrar |
| Pantallas | Ingresar, Registrarse, Invitación, Elegir administración, Sin acceso, Personal, y los vecinos dentro de Unidades |
| Historias | HU-V1, HU-SA1 |
| Reglas | R10, D-016, D-099, D-106, D-107, D-108, D-131 a D-137 |
| Le falta | El texto legal del aviso de privacidad, que hoy es un borrador, y que el administrador principal pueda gestionar personal (P71) |

## Complejos

**Para qué**: describir el edificio. "Complejo" es el nombre interno; en pantalla siempre dice "edificio".

- Datos del edificio: ubicación, pisos, subsuelos y CUIT.
- Unidades con su tipo, piso, superficie y coeficiente.
- Grupos de reparto, categorías de gasto y configuración de intereses, fondo y vencimiento.
- La configuración **se versiona**: cada cambio dice desde cuándo rige y la anterior queda guardada.

| | |
|---|---|
| Quién lo usa | El super admin crea el edificio; los administradores lo configuran |
| Pantallas | Mis edificios, Resumen, Unidades, Grupos, Categorías, Intereses y vencimiento, Confirmar sin saldos previos |
| Historias | HU-A1 |
| Reglas | R01, R02 (desactivada en los edificios), R03, R15, R16 |
| Le falta | El cálculo del doble vencimiento (R26) y una pantalla para cambiar el umbral de deuda chica (R30) |

## Importación

**Para qué**: no tipear a mano un edificio que ya venía funcionando.

- Lee una planilla con las unidades y sus saldos. Con un solo error, no carga nada y dice qué fila corregir.
- Los saldos quedan en borrador hasta compararlos con el listado del administrador anterior.
- Al confirmar, pasan a la cuenta corriente. Es una sola vez por edificio.

| | |
|---|---|
| Quién lo usa | Los administradores suben; el super admin y el administrador principal aceptan y confirman |
| Pantallas | Importar desde Excel, Comparación de saldos, Ajustar saldo inicial |
| Historias | HU-A2 |
| Reglas | R09, D-155, D-156 |
| Límites | Archivo `.xlsx` de hasta 2 MB y 2.000 filas |

## Gastos

**Para qué**: anotar en qué se fue la plata del edificio.

- Proveedores, gastos, notas de crédito y cargos particulares.
- Nada se cobra sin que alguien lo apruebe. Los cargos se pueden subir juntos desde Excel.
- Frena la factura repetida y acomoda solo los gastos que llegan tarde.

```mermaid
stateDiagram-v2
    direction LR
    state "Borrador" as B
    state "Sin lectura automática" as S
    state "En revisión" as R
    state "Aprobado" as A
    [*] --> B: cargar a mano
    [*] --> S: factura sin leer
    [*] --> R: factura leída con dudas
    B --> A: aprobar
    S --> A: revisar y aprobar
    R --> A: revisar y aprobar
    A --> [*]: entra en la liquidación
```

"Sin lectura automática" y "En revisión" ya existen como estados, pero los va a usar de verdad la lectura de
facturas del cambio 14.

| | |
|---|---|
| Quién lo usa | Los administradores cargan y aprueban; el resto del personal mira |
| Pantallas | Gastos, Cargos particulares, Proveedores |
| Historias | HU-A3, HU-A3b |
| Reglas | R12, R14, R16, R22, D-141, D-168 |
| Le falta | Leer facturas con QR e IA y avisar montos fuera de lo común (R23), en el cambio 14 |

## Liquidación

**Para qué**: convertir los gastos del mes en lo que paga cada unidad.

- La preliquidación calcula sin guardar. Lo que muestra es exactamente lo que se emite.
- Los controles avisan o frenan antes de emitir.
- Al emitir se congelan los importes. Después se generan dos PDF por unidad: completo y sin extraordinaria.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Preliquidación: preparar, no guarda nada
    Preliquidación --> Emitida: emitir
    Emitida --> Distribuida: distribuir
    Emitida --> Anulada: anular con motivo
    Anulada --> Preliquidación: volver a preparar el mes
    Distribuida --> [*]
```

| | |
|---|---|
| Quién lo usa | Los administradores preparan, emiten y distribuyen; el super admin y el administrador principal anulan |
| Pantallas | Liquidaciones, Preliquidación, Liquidación emitida |
| Historias | HU-A4, HU-A5, HU-V5 |
| Reglas | R01, R07, R13 a R17, R34, R40 |
| Le falta | Que el vecino baje su PDF desde su pantalla (cambio 11) y la prueba con una liquidación real de un edificio piloto (P1) |

## Cuenta corriente

**Para qué**: saber cuánto debe cada unidad y por qué. Es el corazón del sistema.

- Cada deuda, interés, pago o corrección es un movimiento. **Sólo se agregan, nunca se editan ni se borran.**
- Decide qué se cubre primero cuando un pago no alcanza y calcula el interés, siempre simple.
- La morosidad se calcula desde acá en el momento.

```mermaid
flowchart LR
    L["Liquidación emitida"] -->|suma| C[("Cuenta de<br/>la unidad")]
    I["Interés"] -->|suma| C
    S["Saldo inicial<br/>y ajustes"] -->|suma| C
    P["Pago confirmado"] -->|resta| C
    K["Crédito"] -->|resta| C
    R["Pago revertido"] -->|vuelve a sumar| C
    C --> D["Deuda, saldo a favor<br/>y morosidad"]
```

| | |
|---|---|
| Quién lo usa | Todos, a través de otras pantallas |
| Pantallas | Morosidad, y las correcciones dentro de Liquidación emitida y Ajustar saldo inicial |
| Historias | HU-A8, HU-A9, HU-A10, HU-A11, HU-V2 |
| Reglas | R03 a R06, R08, R18, R20, R25, R30 |
| Le falta | Libre deuda, condonación y gestión judicial (10b); cambio de titular (4d); una pantalla para ver la cuenta de una unidad y otra para corregir un cobro de más, que hoy se hace sólo por la API |

## Pagos

**Para qué**: que el vecino avise que pagó y el administrador lo confirme. PropTech **no cobra ni recibe plata**.

- El vecino sube una foto o un PDF. Si está configurada, la lectura automática propone los datos.
- Un pago informado no baja la deuda hasta que se confirma.
- No acepta dos veces la misma operación del mismo banco en un edificio.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> Informado: el vecino envía el comprobante
    Informado --> Confirmado: el administrador confirma
    Informado --> Rechazado: rechaza con motivo
    Confirmado --> Revertido: el banco lo devolvió
    Confirmado --> Confirmado: reimputar a otra unidad
    Rechazado --> [*]
    Revertido --> [*]
```

| | |
|---|---|
| Quién lo usa | Los vecinos informan; los administradores confirman y rechazan; el super admin y el administrador principal revierten y reimputan |
| Pantallas | Pagos, Mis pagos, Informar un pago |
| Historias | HU-V4, HU-A6, HU-A7 |
| Reglas | R04, R05, R11, R18, R25, D-163 a D-166 |
| Límites | JPG, PNG o PDF de hasta 10 MB; transferencia de los últimos 365 días |
| Le falta | El extracto del banco (cambio 9). La lectura automática nunca se probó contra el servicio real |

## Compartido

No tiene pantallas. Son las piezas que usan los demás: el dinero exacto al centavo, el reparto sin perder
centavos, las listas de provincias y localidades, la conexión con la base, la cola de tareas y los registros
técnicos.

## Políticas

**Todavía no existe** (cambio 6b). Va a permitir que cada edificio tenga reglas propias, como un descuento o un tope,
con un editor visual. El motor propone y el núcleo valida. Está en
[13_motor_de_reglas.md](13_motor_de_reglas.md).

## Avisos

**Todavía no existe** (cambio 13). Va a mandar los emails de vencimiento y de mora (HU-V6, R27 y R28, las dos
propuestas). Hoy el único mail que sale es la invitación.

---

## Qué falta construir, en orden de roadmap

El estado oficial está en [`CHANGES.md`](../CHANGES.md).

| Cambio | Qué agrega | Módulo |
|---|---|---|
| 10b | Condonación, gestión judicial y libre deuda | Cuenta corriente |
| 4d | Cambio de titular | Cuenta corriente |
| 6b | Reglas propias de cada edificio | Políticas |
| 9 | Extracto bancario | Pagos |
| 11 | Portal del vecino: cuánto debo, en qué se gastó, mis PDF | Web |
| 12 | Vista del consejo | Web |
| 13 | Emails de vencimiento y mora | Avisos |
| 14 | Lectura de facturas | Gastos |
| 15 | El piloto: un edificio real, en paralelo con su forma actual de liquidar | Todos |
