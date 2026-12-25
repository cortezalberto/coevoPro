"use client";

/**
 * Gastos del mes (6c, HU-A3): lo que falta aprobar, lo aprobado con sus notas de crédito, el total por
 * grupo y las categorías obligatorias sin gasto. Los totales son los de la API: acá no se suma nada (R07).
 */

import { CircleAlert, CircleCheck, FilePen, type LucideIcon } from "lucide-react";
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
import type {
  EstadoDelGasto,
  Gasto,
  GastosAprobados,
  NotaDeCredito,
  Proveedor,
} from "../../../../lib/api/gastos";
import type { Categoria, Grupo } from "../../../../lib/api/tipos";
import { cuitConGuiones } from "../../../../lib/cuit";
import { dinero } from "../../../../lib/formato";
import { mes, mesYAnio } from "../../../../lib/periodo";
import { ArmazonDelEdificio } from "../Armazon";
import { AYUDA_GASTOS } from "./ayuda";
import { numeroDeComprobante, receptorDistinto } from "./comprobante";
import { AprobarGasto, FormularioDeGasto, FormularioDeNota } from "./Formularios";

const _ESTADO: Record<EstadoDelGasto, string> = {
  borrador: "Borrador",
  sin_ia: "Sin lectura automática",
  en_revision: "En revisión",
  aprobado: "Aprobado",
};

type Abierto =
  | { que: "gasto"; gasto: Gasto | null }
  | { que: "aprobar"; gasto: Gasto }
  | { que: "nota"; gasto: Gasto };

type Props = {
  id: string;
  nombreEdificio: string;
  cuitDelEdificio: string | null;
  periodo: string;
  gastos: Gasto[];
  notas: NotaDeCredito[];
  aprobados: GastosAprobados;
  faltantes: Array<{ id: string; nombre: string }>;
  proveedores: Proveedor[];
  categorias: Categoria[];
  grupos: Grupo[];
  accionGuardar: AccionDePanel;
  accionAprobar: AccionDePanel;
  accionNota: AccionDePanel;
};

export function PantallaGastos({
  id,
  nombreEdificio,
  cuitDelEdificio,
  periodo,
  gastos,
  notas,
  aprobados,
  faltantes,
  proveedores,
  categorias,
  grupos,
  accionGuardar,
  accionAprobar,
  accionNota,
}: Props) {
  const puedeCargar = permite(useSesionDePantalla(), "cargar_gastos_y_preparar_liquidacion", id);
  const [abierto, setAbierto] = useState<Abierto | null>(null);
  const [hecho, setHecho] = useState("");
  const cargarRef = useRef<HTMLButtonElement>(null);
  const aperturaRef = useRef<HTMLElement | null>(null);

  const delMes = (fecha: string) => fecha.slice(0, 7) === periodo;
  const pendientes = gastos.filter((g) => g.estado !== "aprobado" && delMes(g.periodo));
  const listos = gastos.filter((g) => g.estado === "aprobado" && delMes(g.periodo_de_imputacion));

  const nombreDe = (lista: Array<{ id: string; nombre: string }>, buscado: string) =>
    lista.find((item) => item.id === buscado)?.nombre ?? "—";
  const proveedorDe = (gasto: Gasto) =>
    proveedores.find((p) => p.id === gasto.proveedor_id)?.razon_social ?? "Sin proveedor";

  function abrir(nuevo: Abierto, boton: HTMLElement | null) {
    aperturaRef.current = boton;
    setHecho("");
    setAbierto(nuevo);
  }

  function alTerminar(mensaje: string) {
    // Un gasto aprobado cambia de lista y su botón desaparece: el foco vuelve al botón principal.
    const destino = abierto?.que === "aprobar" ? cargarRef.current : aperturaRef.current;
    setAbierto(null);
    setHecho(mensaje);
    destino?.focus();
  }

  const ICONO: Record<Gasto["estado"], LucideIcon> = {
    borrador: FilePen,
    sin_ia: CircleAlert,
    en_revision: CircleAlert,
    aprobado: CircleCheck,
  };

  function fila(gasto: Gasto) {
    const aprobado = gasto.estado === "aprobado";
    const comprobante = numeroDeComprobante(gasto);
    const susNotas = notas.filter((nota) => nota.gasto_id === gasto.id);
    return (
      <li key={gasto.id}>
        <FilaConIcono
          icono={ICONO[gasto.estado]}
          tono={aprobado ? "listo" : "atencion"}
          titulo={gasto.concepto}
          detalle={
            <>
              <span className="fila-de-pago__renglon">
                {proveedorDe(gasto)} · {nombreDe(categorias, gasto.categoria_id)} ·{" "}
                {nombreDe(grupos, gasto.grupo_id)} ·{" "}
                {gasto.tipo === "ordinario" ? "Ordinario" : "Extraordinario"}
              </span>
              {comprobante ? (
                <span className="fila-de-pago__renglon">Factura {comprobante}</span>
              ) : null}
              {!aprobado && receptorDistinto(gasto, cuitDelEdificio) ? (
                <span className="fila-de-pago__renglon">
                  El receptor de la factura ({cuitConGuiones(gasto.documento_receptor ?? "")}) no es
                  el CUIT del edificio.
                </span>
              ) : null}
              {aprobado && gasto.periodo !== gasto.periodo_de_imputacion ? (
                <span className="fila-de-pago__renglon">
                  Es de {mesYAnio(gasto.periodo)}, que ya se emitió: se cobra en{" "}
                  {mes(gasto.periodo_de_imputacion)}.
                </span>
              ) : null}
              {susNotas.map((nota) => (
                <span key={nota.id} className="fila-de-pago__renglon">
                  Nota de crédito {numeroDeComprobante(nota)}: descuenta $ {dinero(nota.importe)} en{" "}
                  {mesYAnio(nota.periodo)}.
                </span>
              ))}
              {puedeCargar && !aprobado ? (
                <span className="acciones-de-la-fila">
                  <button
                    type="button"
                    className="boton-secundario"
                    onClick={(e) => abrir({ que: "aprobar", gasto }, e.currentTarget)}
                  >
                    Aprobar <span className="sr-only">{gasto.concepto}</span>
                  </button>
                  <button
                    type="button"
                    className="boton-secundario"
                    onClick={(e) => abrir({ que: "gasto", gasto }, e.currentTarget)}
                  >
                    Editar <span className="sr-only">{gasto.concepto}</span>
                  </button>
                </span>
              ) : null}
              {puedeCargar && aprobado && comprobante ? (
                <span className="acciones-de-la-fila">
                  <button
                    type="button"
                    className="boton-secundario"
                    onClick={(e) => abrir({ que: "nota", gasto }, e.currentTarget)}
                  >
                    Cargar nota de crédito <span className="sr-only">a {gasto.concepto}</span>
                  </button>
                </span>
              ) : null}
            </>
          }
          fin={
            <>
              <span className="numero-tabular fila-de-pago__monto">$ {dinero(gasto.importe)}</span>
              <span className="fila-de-pago__estado">{_ESTADO[gasto.estado]}</span>
            </>
          }
        />
      </li>
    );
  }

  const titulos = {
    gasto: abierto?.gasto ? "Editar gasto" : "Cargar gasto",
    aprobar: "Aprobar gasto",
    nota: "Cargar nota de crédito",
  };
  const descripciones = {
    gasto: "Queda en borrador hasta que lo apruebes.",
    aprobar: undefined,
    nota: "Descuenta parte de una factura ya cargada.",
  };

  return (
    <ArmazonDelEdificio id={id} nombreEdificio={nombreEdificio} seccionActual="gastos">
      <EncabezadoDePantalla
        titulo="Gastos"
        ayuda={<Ayuda {...AYUDA_GASTOS} />}
        accionPrincipal={
          puedeCargar ? (
            <button
              ref={cargarRef}
              type="button"
              className="boton-principal"
              onClick={(e) => abrir({ que: "gasto", gasto: null }, e.currentTarget)}
            >
              Cargar gasto
            </button>
          ) : undefined
        }
      />
      <SelectorDePeriodo ruta={`/edificios/${id}/gastos`} periodo={periodo} />
      <p role="status" className="texto-secundario aviso-de-estado">
        {hecho}
      </p>

      <div className="disposicion">
        <div className="paneles-apilados">
          <Panel titulo="Para revisar y aprobar" descripcion="Todavía no entran en la liquidación.">
            {pendientes.length === 0 ? (
              <Estados
                tipo="vacio"
                mensaje={`No hay gastos para aprobar en ${mesYAnio(periodo)}`}
                detalle="Los que cargues quedan acá hasta que los apruebes."
              />
            ) : (
              <ul className="lista-de-filas" aria-label="Gastos para revisar y aprobar">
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
                mensaje={`No hay gastos aprobados en ${mesYAnio(periodo)}`}
                detalle="Aparecen acá cuando los aprobás."
              />
            ) : (
              <ul className="lista-de-filas" aria-label="Gastos aprobados">
                {listos.map(fila)}
              </ul>
            )}
          </Panel>
        </div>

        <div className="disposicion__lateral">
          <Panel titulo={`Aprobado en ${mes(periodo)}`} variante="apoyo">
            <dl className="renglones">
              {Object.entries(aprobados.grupos).map(([grupoId, grupo]) => (
                <div key={grupoId} className="renglones__fila">
                  <dt>{nombreDe(grupos, grupoId)}</dt>
                  <dd className="numero-tabular">$ {dinero(grupo.total)}</dd>
                </div>
              ))}
              <div className="renglones__fila">
                <dt>Total</dt>
                <dd className="numero-tabular">$ {dinero(aprobados.total)}</dd>
              </div>
            </dl>
          </Panel>
          {faltantes.length > 0 ? (
            <Panel titulo="Faltan gastos obligatorios" variante="apoyo">
              <ul
                className="lista-de-filas lista-de-filas--compacta"
                aria-label="Categorías obligatorias sin gasto"
              >
                {faltantes.map((categoria) => (
                  <li key={categoria.id}>
                    <FilaConIcono
                      icono={CircleAlert}
                      tono="atencion"
                      titulo={categoria.nombre}
                      detalle={`No tiene un gasto aprobado en ${mes(periodo)}.`}
                    />
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </div>
      </div>

      <PanelLateral
        abierto={abierto !== null}
        titulo={abierto ? titulos[abierto.que] : ""}
        descripcion={abierto ? descripciones[abierto.que] : undefined}
        alCerrar={() => setAbierto(null)}
        devolverFocoA={aperturaRef}
      >
        {abierto?.que === "gasto" ? (
          <FormularioDeGasto
            key={abierto.gasto?.id ?? "nuevo"}
            gasto={abierto.gasto}
            periodo={periodo}
            proveedores={proveedores}
            categorias={categorias}
            grupos={grupos}
            accion={accionGuardar}
            alTerminar={alTerminar}
          />
        ) : null}
        {abierto?.que === "aprobar" ? (
          <AprobarGasto
            key={abierto.gasto.id}
            gasto={abierto.gasto}
            cuitDelEdificio={cuitDelEdificio}
            accion={accionAprobar}
            alTerminar={alTerminar}
            alCancelar={() => {
              setAbierto(null);
              aperturaRef.current?.focus();
            }}
          />
        ) : null}
        {abierto?.que === "nota" ? (
          <FormularioDeNota
            key={abierto.gasto.id}
            gasto={abierto.gasto}
            periodo={periodo}
            accion={accionNota}
            alTerminar={alTerminar}
          />
        ) : null}
      </PanelLateral>
    </ArmazonDelEdificio>
  );
}
