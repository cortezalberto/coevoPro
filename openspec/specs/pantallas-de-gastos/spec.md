# pantallas-de-gastos Specification

## Purpose
Define las pantallas con las que el personal del edificio carga y aprueba gastos, notas de crédito, cargos
particulares y proveedores (HU-A3, HU-A3b, D-144, D-170), con los importes que da la API.

## Requirements

### Requirement: Gastos del período
La pantalla SHALL mostrar los gastos del período elegido, separados entre los que faltan aprobar y los aprobados, con los totales que da la API.

#### Scenario: Factura repetida
- **WHEN** se guarda un gasto con los cuatro datos de una factura ya cargada en el edificio
- **THEN** el gasto no se crea y el error aparece en el número de comprobante

#### Scenario: Receptor distinto
- **WHEN** el documento del receptor no es el CUIT del edificio
- **THEN** la pantalla avisa antes de aprobar y permite aprobar igual

#### Scenario: Borrar un dato opcional
- **WHEN** se edita un gasto en borrador y se vacían el proveedor, los datos de la factura o el receptor
- **THEN** el gasto queda sin esos datos

#### Scenario: Gasto de un período ya emitido
- **WHEN** se aprueba un gasto cuyo período ya se emitió
- **THEN** aparece en el período en el que se cobra, con su período de origen

### Requirement: Notas de crédito visibles
La API SHALL listar las notas de crédito de un edificio, con el permiso de lectura de los gastos, y la pantalla SHALL mostrar cada una bajo su gasto.

#### Scenario: Nota que supera el tope
- **WHEN** la nota supera lo que queda de la factura
- **THEN** no se guarda y el error aparece en el importe, con lo que queda

#### Scenario: Otro edificio
- **WHEN** alguien pide las notas de un edificio que no alcanza
- **THEN** la API responde 404

### Requirement: Cargos particulares
La pantalla SHALL permitir cargar, editar, aprobar e importar cargos de una unidad, y mostrar el total aprobado del período que da la API.

#### Scenario: Planilla con errores
- **WHEN** alguna fila tiene un problema
- **THEN** no se carga ningún cargo y se muestra el motivo de cada fila

### Requirement: Proveedores
La pantalla SHALL permitir agregar, editar, desactivar y reactivar proveedores.

#### Scenario: CUIT repetido
- **WHEN** ya hay un proveedor con ese CUIT en el edificio
- **THEN** no se guarda y el error aparece en el CUIT

### Requirement: Datos de configuración que usan los gastos
La API SHALL permitir editar el CUIT del edificio y la marca de gasto obligatorio de una categoría, con el permiso `configurar_padron` y su auditoría.

#### Scenario: CUIT inválido
- **WHEN** el CUIT no tiene once dígitos con su verificador
- **THEN** la API responde 422 en el campo `cuit`

### Requirement: Permisos en pantalla
La web SHALL ocultar cargar, editar y aprobar a quien no tiene `cargar_gastos_y_preparar_liquidacion`.

#### Scenario: Consejo
- **WHEN** entra alguien que sólo puede ver la configuración
- **THEN** ve las listas sin botones de escritura
