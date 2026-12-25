"use client";

/** Proveedores del edificio (6c): agregar, editar la razón social, desactivar y reactivar. */

import { Truck } from "lucide-react";
import { useActionState, useRef, useState } from "react";
import { Ayuda } from "../../../../componentes/Ayuda";
import { EncabezadoDePantalla } from "../../../../componentes/EncabezadoDePantalla";
import { Estados } from "../../../../componentes/Estados";
import { FilaConIcono } from "../../../../componentes/FilaConIcono";
import { Campo, Formulario } from "../../../../componentes/Formulario";
import { Panel } from "../../../../componentes/Panel";
import { PanelLateral } from "../../../../componentes/PanelLateral";
import { permite, useSesionDePantalla } from "../../../../componentes/SesionDePantalla";
import { useEnvioDePanel } from "../../../../componentes/useEnvioDePanel";
import type { AccionDePanel } from "../../../../lib/api/estadoDePanel";
import type { Proveedor } from "../../../../lib/api/gastos";
import { cuitConGuiones } from "../../../../lib/cuit";
import { ArmazonDelEdificio } from "../Armazon";
import { AYUDA_PROVEEDORES } from "./ayuda";

type Props = {
  id: string;
  nombreEdificio: string;
  proveedores: Proveedor[];
  accionGuardar: AccionDePanel;
  accionEstado: AccionDePanel;
};

function FormularioDeProveedor({
  proveedor,
  accion,
  alTerminar,
}: {
  proveedor: Proveedor | null;
  accion: AccionDePanel;
  alTerminar: (hecho: string) => void;
}) {
  const [estado, enviar, enCurso] = useEnvioDePanel(accion, alTerminar);
  return (
    <Formulario
      aria-label={proveedor ? "Editar proveedor" : "Agregar proveedor"}
      erroresPorCampo={estado?.erroresPorCampo ?? {}}
      erroresDesconocidos={estado?.erroresDesconocidos ?? []}
      action={enviar}
    >
      {proveedor ? <input type="hidden" name="proveedor_id" value={proveedor.id} /> : null}
      <Campo
        nombre="razon_social"
        name="razon_social"
        etiqueta="Razón social"
        maxLength={200}
        defaultValue={proveedor?.razon_social}
        required
      />
      {proveedor ? (
        <p className="texto-secundario">CUIT {cuitConGuiones(proveedor.cuit)}. No se cambia.</p>
      ) : (
        <Campo nombre="cuit" name="cuit" etiqueta="CUIT" autoComplete="off" required />
      )}
      <button type="submit" className="boton-principal" disabled={enCurso} aria-busy={enCurso}>
        Guardar
      </button>
    </Formulario>
  );
}

export function PantallaProveedores({
  id,
  nombreEdificio,
  proveedores,
  accionGuardar,
  accionEstado,
}: Props) {
  const puedeCargar = permite(useSesionDePantalla(), "cargar_gastos_y_preparar_liquidacion", id);
  const [abierto, setAbierto] = useState<{ proveedor: Proveedor | null } | null>(null);
  const [hecho, setHecho] = useState("");
  const [estado, enviarEstado, enCurso] = useActionState(accionEstado, null);
  const agregarRef = useRef<HTMLButtonElement>(null);
  const aperturaRef = useRef<HTMLElement | null>(null);

  function abrir(proveedor: Proveedor | null, boton: HTMLElement | null) {
    aperturaRef.current = boton;
    setHecho("");
    setAbierto({ proveedor });
  }

  function alTerminar(mensaje: string) {
    setAbierto(null);
    setHecho(mensaje);
    aperturaRef.current?.focus();
  }

  return (
    <ArmazonDelEdificio id={id} nombreEdificio={nombreEdificio} seccionActual="proveedores">
      <EncabezadoDePantalla
        titulo="Proveedores"
        ayuda={<Ayuda {...AYUDA_PROVEEDORES} />}
        accionPrincipal={
          puedeCargar ? (
            <button
              ref={agregarRef}
              type="button"
              className="boton-principal"
              onClick={(e) => abrir(null, e.currentTarget)}
            >
              Agregar proveedor
            </button>
          ) : undefined
        }
      />
      <p role="status" className="texto-secundario aviso-de-estado">
        {hecho || estado?.hecho}
      </p>
      {estado?.erroresDesconocidos.map((mensaje) => (
        <div key={mensaje} role="alert" className="formulario__resumen">
          {mensaje}
        </div>
      ))}

      <Panel
        titulo="Proveedores del edificio"
        descripcion="Un proveedor no se borra: se desactiva y conserva sus gastos."
      >
        {proveedores.length === 0 ? (
          <Estados
            tipo="vacio"
            mensaje="Todavía no hay proveedores"
            detalle="Sumá a quién le paga el edificio, con su CUIT."
          />
        ) : (
          <ul className="lista-de-filas" aria-label="Proveedores">
            {proveedores.map((proveedor) => (
              <li key={proveedor.id}>
                <FilaConIcono
                  icono={Truck}
                  tono={proveedor.activo ? "listo" : "neutro"}
                  titulo={proveedor.razon_social}
                  detalle={
                    <>
                      <span className="fila-de-pago__renglon">
                        CUIT {cuitConGuiones(proveedor.cuit)}
                      </span>
                      {puedeCargar ? (
                        <form action={enviarEstado} className="acciones-de-la-fila">
                          <input type="hidden" name="proveedor_id" value={proveedor.id} />
                          <input
                            type="hidden"
                            name="activo"
                            value={proveedor.activo ? "false" : "true"}
                          />
                          <button
                            type="button"
                            className="boton-secundario"
                            onClick={(e) => abrir(proveedor, e.currentTarget)}
                          >
                            Editar <span className="sr-only">{proveedor.razon_social}</span>
                          </button>
                          <button
                            type="submit"
                            className="boton-secundario"
                            aria-disabled={enCurso}
                            onClick={() => setHecho("")}
                          >
                            {proveedor.activo ? "Desactivar" : "Reactivar"}{" "}
                            <span className="sr-only">{proveedor.razon_social}</span>
                          </button>
                        </form>
                      ) : null}
                    </>
                  }
                  fin={
                    <span className="fila-de-pago__estado">
                      {proveedor.activo ? "Activo" : "Desactivado"}
                    </span>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <PanelLateral
        abierto={abierto !== null}
        titulo={abierto?.proveedor ? "Editar proveedor" : "Agregar proveedor"}
        alCerrar={() => setAbierto(null)}
        devolverFocoA={aperturaRef}
      >
        {abierto ? (
          <FormularioDeProveedor
            key={abierto.proveedor?.id ?? "nuevo"}
            proveedor={abierto.proveedor}
            accion={accionGuardar}
            alTerminar={alTerminar}
          />
        ) : null}
      </PanelLateral>
    </ArmazonDelEdificio>
  );
}
