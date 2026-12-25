"use client";

/** Los tres paneles de Gastos (6c): cargar o editar, aprobar y nota de crédito. */

import { Campo, CampoDeLista, Formulario } from "../../../../componentes/Formulario";
import { useEnvioDePanel } from "../../../../componentes/useEnvioDePanel";
import type { AccionDePanel } from "../../../../lib/api/estadoDePanel";
import type { DatosDeFactura, Gasto, Proveedor } from "../../../../lib/api/gastos";
import type { Categoria, Grupo } from "../../../../lib/api/tipos";
import { cuitConGuiones } from "../../../../lib/cuit";
import { dinero } from "../../../../lib/formato";
import { mesYAnio } from "../../../../lib/periodo";
import { numeroDeComprobante, receptorDistinto } from "./comprobante";

type Envio = { accion: AccionDePanel; alTerminar: (hecho: string) => void };

function CamposDelComprobante({
  de,
  required,
}: {
  de?: Partial<DatosDeFactura> | null;
  required?: boolean;
}) {
  return (
    <>
      <Campo
        nombre="cuit_emisor"
        name="cuit_emisor"
        etiqueta="CUIT del emisor"
        defaultValue={cuitConGuiones(de?.cuit_emisor ?? "")}
        required={required}
      />
      <Campo
        nombre="punto_de_venta"
        name="punto_de_venta"
        etiqueta="Punto de venta"
        defaultValue={de?.punto_de_venta ?? ""}
        required={required}
      />
      <Campo
        nombre="tipo_de_comprobante"
        name="tipo_de_comprobante"
        etiqueta="Tipo de comprobante"
        defaultValue={de?.tipo_de_comprobante ?? ""}
        required={required}
      />
      <Campo
        nombre="numero_de_comprobante"
        name="numero_de_comprobante"
        etiqueta="Número"
        defaultValue={de?.numero_de_comprobante ?? ""}
        required={required}
      />
    </>
  );
}

export function FormularioDeGasto({
  gasto,
  periodo,
  proveedores,
  categorias,
  grupos,
  accion,
  alTerminar,
}: Envio & {
  gasto: Gasto | null;
  periodo: string;
  proveedores: Proveedor[];
  categorias: Categoria[];
  grupos: Grupo[];
}) {
  const [estado, enviar, enCurso] = useEnvioDePanel(accion, alTerminar);
  // Lo desactivado no se ofrece, salvo que sea lo que el gasto ya tiene.
  const deProveedor = proveedores.filter((p) => p.activo || p.id === gasto?.proveedor_id);
  const deCategoria = categorias.filter((c) => c.activa || c.id === gasto?.categoria_id);
  const deGrupo = grupos.filter((g) => g.activo || g.id === gasto?.grupo_id);
  return (
    <Formulario
      aria-label={gasto ? "Editar gasto" : "Cargar gasto"}
      erroresPorCampo={estado?.erroresPorCampo ?? {}}
      erroresDesconocidos={estado?.erroresDesconocidos ?? []}
      action={enviar}
    >
      {gasto ? <input type="hidden" name="gasto_id" value={gasto.id} /> : null}
      <CampoDeLista
        nombre="proveedor_id"
        name="proveedor_id"
        etiqueta="Proveedor (opcional)"
        defaultValue={gasto?.proveedor_id ?? ""}
      >
        <option value="">Sin proveedor</option>
        {deProveedor.map((p) => (
          <option key={p.id} value={p.id}>
            {p.razon_social}
          </option>
        ))}
      </CampoDeLista>
      <Campo
        nombre="concepto"
        name="concepto"
        etiqueta="Concepto"
        maxLength={200}
        defaultValue={gasto?.concepto}
        required
      />
      <Campo
        nombre="importe"
        name="importe"
        etiqueta="Importe total, con IVA"
        inputMode="decimal"
        autoComplete="off"
        defaultValue={gasto ? dinero(gasto.importe) : ""}
        required
      />
      <Campo
        nombre="periodo"
        name="periodo"
        etiqueta="Período"
        type="month"
        defaultValue={gasto?.periodo.slice(0, 7) ?? periodo}
        required
      />
      <CampoDeLista
        nombre="categoria_id"
        name="categoria_id"
        etiqueta="Categoría"
        defaultValue={gasto?.categoria_id ?? ""}
        required
      >
        <option value="">Elegí una categoría</option>
        {deCategoria.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nombre}
          </option>
        ))}
      </CampoDeLista>
      <CampoDeLista
        nombre="grupo_id"
        name="grupo_id"
        etiqueta="Grupo de reparto"
        defaultValue={gasto?.grupo_id ?? deGrupo.find((g) => g.es_generales)?.id ?? ""}
        required
      >
        <option value="">Elegí un grupo</option>
        {deGrupo.map((g) => (
          <option key={g.id} value={g.id}>
            {g.nombre}
          </option>
        ))}
      </CampoDeLista>
      <CampoDeLista
        nombre="tipo"
        name="tipo"
        etiqueta="Tipo"
        defaultValue={gasto?.tipo ?? "ordinario"}
      >
        <option value="ordinario">Ordinario</option>
        <option value="extraordinario">Extraordinario</option>
      </CampoDeLista>
      <fieldset className="formulario__grupo">
        <legend>Factura (opcional)</legend>
        <p className="texto-secundario">
          Si cargás uno de estos cuatro datos, completá los otros tres.
        </p>
        <CamposDelComprobante de={gasto} />
      </fieldset>
      <Campo
        nombre="documento_receptor"
        name="documento_receptor"
        etiqueta="Documento del receptor (opcional)"
        defaultValue={cuitConGuiones(gasto?.documento_receptor ?? "")}
      />
      <button type="submit" className="boton-principal" disabled={enCurso} aria-busy={enCurso}>
        {gasto ? "Guardar" : "Guardar en borrador"}
      </button>
    </Formulario>
  );
}

export function AprobarGasto({
  gasto,
  cuitDelEdificio,
  accion,
  alTerminar,
  alCancelar,
}: Envio & { gasto: Gasto; cuitDelEdificio: string | null; alCancelar: () => void }) {
  const [estado, enviar, enCurso] = useEnvioDePanel(accion, alTerminar);
  return (
    <Formulario
      aria-label="Aprobar gasto"
      erroresPorCampo={estado?.erroresPorCampo ?? {}}
      erroresDesconocidos={estado?.erroresDesconocidos ?? []}
      action={enviar}
    >
      <input type="hidden" name="gasto_id" value={gasto.id} />
      <p>
        Vas a aprobar <strong>{gasto.concepto}</strong> por{" "}
        <span className="numero-tabular">$ {dinero(gasto.importe)}</span>.
      </p>
      {receptorDistinto(gasto, cuitDelEdificio) ? (
        <p className="aviso">
          El receptor de la factura ({cuitConGuiones(gasto.documento_receptor ?? "")}) no es el CUIT
          del edificio ({cuitConGuiones(cuitDelEdificio ?? "")}). Podés aprobarlo igual.
        </p>
      ) : null}
      <p>
        Entra en la liquidación de {mesYAnio(gasto.periodo)}. Si ese mes ya se emitió, entra en el
        primero sin emitir. Una vez aprobado no se puede cambiar.
      </p>
      <div className="panel-lateral__acciones">
        <button type="button" className="boton-secundario" onClick={alCancelar}>
          Cancelar
        </button>
        <button type="submit" className="boton-principal" disabled={enCurso} aria-busy={enCurso}>
          Aprobar
        </button>
      </div>
    </Formulario>
  );
}

export function FormularioDeNota({
  gasto,
  periodo,
  accion,
  alTerminar,
}: Envio & { gasto: Gasto; periodo: string }) {
  const [estado, enviar, enCurso] = useEnvioDePanel(accion, alTerminar);
  return (
    <>
      <dl className="renglones">
        <div className="renglones__fila">
          <dt>Gasto</dt>
          <dd>{gasto.concepto}</dd>
        </div>
        <div className="renglones__fila">
          <dt>Factura</dt>
          <dd className="numero-tabular">{numeroDeComprobante(gasto)}</dd>
        </div>
        <div className="renglones__fila">
          <dt>Importe de la factura</dt>
          <dd className="numero-tabular">$ {dinero(gasto.importe)}</dd>
        </div>
      </dl>
      <Formulario
        aria-label="Cargar nota de crédito"
        erroresPorCampo={estado?.erroresPorCampo ?? {}}
        erroresDesconocidos={estado?.erroresDesconocidos ?? []}
        action={enviar}
      >
        <input type="hidden" name="gasto_id" value={gasto.id} />
        <Campo
          nombre="importe"
          name="importe"
          etiqueta="Importe de la nota"
          inputMode="decimal"
          autoComplete="off"
          required
        />
        <Campo
          nombre="periodo"
          name="periodo"
          etiqueta="Período"
          type="month"
          defaultValue={periodo}
          required
        />
        <CamposDelComprobante de={{ cuit_emisor: gasto.cuit_emisor }} required />
        <button type="submit" className="boton-principal" disabled={enCurso} aria-busy={enCurso}>
          Guardar
        </button>
      </Formulario>
    </>
  );
}
