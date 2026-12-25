"use client";

/** Los tres paneles de Cargos particulares (6c): cargar o editar, aprobar e importar desde Excel. */

import { Campo, CampoDeLista, Formulario } from "../../../../componentes/Formulario";
import { useEnvioDePanel } from "../../../../componentes/useEnvioDePanel";
import type { AccionDePanel } from "../../../../lib/api/estadoDePanel";
import type { CargoParticular } from "../../../../lib/api/gastos";
import type { Unidad } from "../../../../lib/api/tipos";
import { dinero } from "../../../../lib/formato";
import { mesYAnio } from "../../../../lib/periodo";

type Envio = { accion: AccionDePanel; alTerminar: (hecho: string) => void };

export function FormularioDeCargo({
  cargo,
  periodo,
  unidades,
  accion,
  alTerminar,
}: Envio & { cargo: CargoParticular | null; periodo: string; unidades: Unidad[] }) {
  const [estado, enviar, enCurso] = useEnvioDePanel(accion, alTerminar);
  return (
    <Formulario
      aria-label={cargo ? "Editar cargo" : "Cargar cargo"}
      erroresPorCampo={estado?.erroresPorCampo ?? {}}
      erroresDesconocidos={estado?.erroresDesconocidos ?? []}
      action={enviar}
    >
      {cargo ? <input type="hidden" name="cargo_id" value={cargo.id} /> : null}
      <CampoDeLista
        nombre="unidad_id"
        name="unidad_id"
        etiqueta="Unidad"
        defaultValue={cargo?.unidad_id ?? ""}
        required
      >
        <option value="">Elegí una unidad</option>
        {unidades.map((unidad) => (
          <option key={unidad.id} value={unidad.id}>
            {unidad.identificador}
          </option>
        ))}
      </CampoDeLista>
      <Campo
        nombre="concepto"
        name="concepto"
        etiqueta="Concepto"
        maxLength={200}
        defaultValue={cargo?.concepto}
        required
      />
      <Campo
        nombre="importe"
        name="importe"
        etiqueta="Importe"
        inputMode="decimal"
        autoComplete="off"
        defaultValue={cargo ? dinero(cargo.importe) : ""}
        required
      />
      <Campo
        nombre="periodo"
        name="periodo"
        etiqueta="Período"
        type="month"
        defaultValue={cargo?.periodo.slice(0, 7) ?? periodo}
        required
      />
      <Campo
        nombre="motivo"
        name="motivo"
        etiqueta="Motivo"
        maxLength={500}
        defaultValue={cargo?.motivo}
        required
      />
      <button type="submit" className="boton-principal" disabled={enCurso} aria-busy={enCurso}>
        {cargo ? "Guardar" : "Guardar en borrador"}
      </button>
    </Formulario>
  );
}

export function AprobarCargo({
  cargo,
  unidad,
  accion,
  alTerminar,
  alCancelar,
}: Envio & { cargo: CargoParticular; unidad: string; alCancelar: () => void }) {
  const [estado, enviar, enCurso] = useEnvioDePanel(accion, alTerminar);
  return (
    <Formulario
      aria-label="Aprobar cargo"
      erroresPorCampo={estado?.erroresPorCampo ?? {}}
      erroresDesconocidos={estado?.erroresDesconocidos ?? []}
      action={enviar}
    >
      <input type="hidden" name="cargo_id" value={cargo.id} />
      <p>
        Vas a aprobar <strong>{cargo.concepto}</strong> por{" "}
        <span className="numero-tabular">$ {dinero(cargo.importe)}</span>. Lo paga sólo la unidad{" "}
        {unidad}.
      </p>
      <p>
        Entra en la liquidación de {mesYAnio(cargo.periodo)}. Si ese mes ya se emitió, entra en el
        primero sin emitir. Una vez aprobado no se pueden cambiar la unidad, el importe ni el
        período.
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

export function ImportarCargos({ periodo, accion, alTerminar }: Envio & { periodo: string }) {
  const [estado, enviar, enCurso] = useEnvioDePanel(accion, alTerminar);
  const filas = estado?.filas ?? [];
  return (
    <Formulario
      aria-label="Importar cargos desde Excel"
      erroresPorCampo={estado?.erroresPorCampo ?? {}}
      erroresDesconocidos={estado?.erroresDesconocidos ?? []}
      action={enviar}
    >
      <Campo
        nombre="periodo"
        name="periodo"
        etiqueta="Período"
        type="month"
        defaultValue={periodo}
        required
      />
      <Campo
        nombre="archivo"
        name="archivo"
        etiqueta="Archivo de Excel (hasta 2 MB y 2.000 filas)"
        type="file"
        accept=".xlsx"
        required
      />
      {filas.length > 0 ? (
        <div role="alert" className="formulario__resumen">
          <p>No se cargó ningún cargo. Corregí estas filas y volvé a subir el archivo:</p>
          <ul>
            {filas.map(({ fila, motivo }, posicion) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: lista fija, sin reordenar ni quitar.
              <li key={posicion}>
                Fila {fila ?? "—"}: {motivo}.
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <button type="submit" className="boton-principal" disabled={enCurso} aria-busy={enCurso}>
        Importar
      </button>
    </Formulario>
  );
}
