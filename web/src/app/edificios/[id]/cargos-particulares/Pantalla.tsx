"use client";

/** Cargos particulares del mes (6c, HU-A3b): cada uno lo paga sólo su unidad. El total es el de la API. */

import { CircleCheck, UserCheck } from "lucide-react";
import { useRef, useState } from "react";
import { Ayuda } from "../../../../componentes/Ayuda";
import { EncabezadoDePantalla } from "../../../../componentes/EncabezadoDePantalla";
import { Estados } from "../../../../componentes/Estados";
import { FilaConIcono } from "../../../../componentes/FilaConIcono";
import { Panel } from "../../../../componentes/Panel";
import { PanelLateral } from "../../../../componentes/PanelLateral";
import { SelectorDePeriodo } from "../../../../componentes/SelectorDePeriodo";
import { permite, useSesionDePantalla } from "../../../../componentes/SesionDePantalla";
import type { AccionDePanel } from "../../../../lib/api/estadoDePanel";
import type { CargoParticular } from "../../../../lib/api/gastos";
import type { Unidad } from "../../../../lib/api/tipos";
import { dinero } from "../../../../lib/formato";
import { mes, mesYAnio } from "../../../../lib/periodo";
import { ArmazonDelEdificio } from "../Armazon";
import { AYUDA_CARGOS } from "./ayuda";
import { AprobarCargo, FormularioDeCargo, ImportarCargos } from "./Formularios";

type Abierto =
  | { que: "cargo"; cargo: CargoParticular | null }
  | { que: "aprobar"; cargo: CargoParticular }
  | { que: "importar" };

type Props = {
  id: string;
  nombreEdificio: string;
  periodo: string;
  cargos: CargoParticular[];
  total: string;
  unidades: Unidad[];
  accionGuardar: AccionDePanel;
  accionAprobar: AccionDePanel;
  accionImportar: AccionDePanel;
};

export function PantallaCargos({
  id,
  nombreEdificio,
  periodo,
  cargos,
  total,
  unidades,
  accionGuardar,
  accionAprobar,
  accionImportar,
}: Props) {
  const puedeCargar = permite(useSesionDePantalla(), "cargar_gastos_y_preparar_liquidacion", id);
  const [abierto, setAbierto] = useState<Abierto | null>(null);
  const [hecho, setHecho] = useState("");
  const cargarRef = useRef<HTMLButtonElement>(null);
  const aperturaRef = useRef<HTMLElement | null>(null);

  const delMes = cargos.filter((cargo) => cargo.periodo.slice(0, 7) === periodo);
  const pendientes = delMes.filter((cargo) => cargo.estado !== "aprobado");
  const listos = delMes.filter((cargo) => cargo.estado === "aprobado");
  const unidadDe = (cargo: CargoParticular) =>
    unidades.find((unidad) => unidad.id === cargo.unidad_id)?.identificador ?? "—";

  function abrir(nuevo: Abierto, boton: HTMLElement) {
    aperturaRef.current = boton;
    setHecho("");
    setAbierto(nuevo);
  }

  function alTerminar(mensaje: string) {
    // Un cargo aprobado cambia de lista y su botón desaparece: el foco vuelve al botón principal.
    const destino = abierto?.que === "aprobar" ? cargarRef.current : aperturaRef.current;
    setAbierto(null);
    setHecho(mensaje);
    destino?.focus();
  }

  function fila(cargo: CargoParticular) {
    const aprobado = cargo.estado === "aprobado";
    const cual = `${cargo.concepto}, unidad ${unidadDe(cargo)}`;
    return (
      <li key={cargo.id}>
        <FilaConIcono
          icono={aprobado ? CircleCheck : UserCheck}
          tono={aprobado ? "listo" : "atencion"}
          titulo={cargo.concepto}
          detalle={
            <>
              <span className="fila-de-pago__renglon">Unidad {unidadDe(cargo)}</span>
              <span className="fila-de-pago__renglon">Motivo: {cargo.motivo}</span>
              {puedeCargar && !aprobado ? (
                <span className="acciones-de-la-fila">
                  <button
                    type="button"
                    className="boton-secundario"
                    onClick={(e) => abrir({ que: "aprobar", cargo }, e.currentTarget)}
                  >
                    Aprobar <span className="sr-only">{cual}</span>
                  </button>
                  <button
                    type="button"
                    className="boton-secundario"
                    onClick={(e) => abrir({ que: "cargo", cargo }, e.currentTarget)}
                  >
                    Editar <span className="sr-only">{cual}</span>
                  </button>
                </span>
              ) : null}
            </>
          }
          fin={
            <>
              <span className="numero-tabular fila-de-pago__monto">$ {dinero(cargo.importe)}</span>
              <span className="fila-de-pago__estado">{aprobado ? "Aprobado" : "Borrador"}</span>
            </>
          }
        />
      </li>
    );
  }

  let titulo = "Importar cargos desde Excel";
  let descripcion: string | undefined =
    "Tres columnas: unidad, concepto e importe. La primera fila es el encabezado.";
  if (abierto?.que === "aprobar") {
    titulo = "Aprobar cargo";
    descripcion = undefined;
  } else if (abierto?.que === "cargo") {
    titulo = abierto.cargo ? "Editar cargo" : "Cargar cargo";
    descripcion = "Queda en borrador hasta que lo apruebes.";
  }

  return (
    <ArmazonDelEdificio id={id} nombreEdificio={nombreEdificio} seccionActual="cargos-particulares">
      <EncabezadoDePantalla
        titulo="Cargos particulares"
        ayuda={<Ayuda {...AYUDA_CARGOS} />}
        accionPrincipal={
          puedeCargar ? (
            <button
              ref={cargarRef}
              type="button"
              className="boton-principal"
              onClick={(e) => abrir({ que: "cargo", cargo: null }, e.currentTarget)}
            >
              Cargar cargo
            </button>
          ) : undefined
        }
      />
      <SelectorDePeriodo ruta={`/edificios/${id}/cargos-particulares`} periodo={periodo} />
      <p role="status" className="texto-secundario aviso-de-estado">
        {hecho}
      </p>

      <div className="disposicion">
        <div className="paneles-apilados">
          <Panel
            titulo="Para aprobar"
            descripcion="Cada cargo lo paga sólo su unidad."
            accion={
              puedeCargar ? (
                <button
                  type="button"
                  className="boton-secundario"
                  onClick={(e) => abrir({ que: "importar" }, e.currentTarget)}
                >
                  Importar desde Excel
                </button>
              ) : undefined
            }
          >
            {pendientes.length === 0 ? (
              <Estados
                tipo="vacio"
                mensaje={`No hay cargos para aprobar en ${mesYAnio(periodo)}`}
                detalle="Los que cargues quedan acá hasta que los apruebes."
              />
            ) : (
              <ul className="lista-de-filas" aria-label="Cargos para aprobar">
                {pendientes.map(fila)}
              </ul>
            )}
          </Panel>
          <Panel
            titulo="Aprobados"
            descripcion={`Entran en la liquidación de ${mesYAnio(periodo)}.`}
          >
            {listos.length === 0 ? (
              <Estados
                tipo="vacio"
                mensaje={`No hay cargos aprobados en ${mesYAnio(periodo)}`}
                detalle="Aparecen acá cuando los aprobás."
              />
            ) : (
              <ul className="lista-de-filas" aria-label="Cargos aprobados">
                {listos.map(fila)}
              </ul>
            )}
          </Panel>
        </div>
        <div className="disposicion__lateral">
          <Panel titulo={`Aprobado en ${mes(periodo)}`} variante="apoyo">
            <dl className="renglones">
              <div className="renglones__fila">
                <dt>Total</dt>
                <dd className="numero-tabular">$ {dinero(total)}</dd>
              </div>
            </dl>
          </Panel>
        </div>
      </div>

      <PanelLateral
        abierto={abierto !== null}
        titulo={titulo}
        descripcion={descripcion}
        alCerrar={() => setAbierto(null)}
        devolverFocoA={aperturaRef}
      >
        {abierto?.que === "cargo" ? (
          <FormularioDeCargo
            key={abierto.cargo?.id ?? "nuevo"}
            cargo={abierto.cargo}
            periodo={periodo}
            unidades={unidades}
            accion={accionGuardar}
            alTerminar={alTerminar}
          />
        ) : null}
        {abierto?.que === "aprobar" ? (
          <AprobarCargo
            key={abierto.cargo.id}
            cargo={abierto.cargo}
            unidad={unidadDe(abierto.cargo)}
            accion={accionAprobar}
            alTerminar={alTerminar}
            alCancelar={() => {
              setAbierto(null);
              aperturaRef.current?.focus();
            }}
          />
        ) : null}
        {abierto?.que === "importar" ? (
          <ImportarCargos periodo={periodo} accion={accionImportar} alTerminar={alTerminar} />
        ) : null}
      </PanelLateral>
    </ArmazonDelEdificio>
  );
}
