"use client";

/**
 * El envío de un formulario que vive en un panel lateral (6c). El estado es del formulario, no de la
 * pantalla: al cerrar el panel se descarta con él, y abrirlo de nuevo no arrastra errores viejos.
 */

import { useActionState } from "react";
import type { AccionDePanel, EstadoDePanel } from "../lib/api/estadoDePanel";

export function useEnvioDePanel(accion: AccionDePanel, alTerminar: (hecho: string) => void) {
  return useActionState<EstadoDePanel, FormData>(async (previo, datos) => {
    const estado = await accion(previo, datos);
    if (estado?.hecho) alTerminar(estado.hecho);
    return estado;
  }, null);
}
