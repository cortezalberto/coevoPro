/**
 * El resultado de escribir en la API, llevado al estado que muestra un formulario en su panel lateral
 * (6c): el error va al campo que nombra la API y nunca se muestra el texto de ella (L-007).
 */

import type { ErrorDeArchivo, ResultadoApi } from "./cliente";
import { erroresDeFormulario, MENSAJE_SIN_SESION } from "./mensajes";

export type EstadoDePanel = {
  erroresPorCampo: Record<string, string>;
  erroresDesconocidos: string[];
  /** Lo que se hizo, para anunciarlo al cerrar el panel. Sólo viene si salió bien. */
  hecho?: string;
  /** Las filas con problemas de una planilla rechazada. */
  filas?: ErrorDeArchivo[];
} | null;

export type AccionDePanel = (previo: EstadoDePanel, datos: FormData) => Promise<EstadoDePanel>;

type Opciones = {
  hecho: string;
  /** Los campos del formulario: el error de otro va sólo al resumen. */
  campos?: string[];
  /** Un mensaje propio para el error de un campo, en vez del general. */
  mensajes?: Record<string, string>;
  /** Un 409: a qué campo va cada `campo` de la API y con qué mensaje. */
  conflictos?: Record<string, [campo: string, mensaje: string]>;
  /** "No podés ...". */
  sinPermiso: string;
};

export const conErrores = (erroresPorCampo: Record<string, string>): EstadoDePanel => ({
  erroresPorCampo,
  erroresDesconocidos: [],
});

const general = (mensaje: string): EstadoDePanel => ({
  erroresPorCampo: {},
  erroresDesconocidos: [mensaje],
});

export function estadoDePanel(resultado: ResultadoApi<unknown>, opciones: Opciones): EstadoDePanel {
  const { campos = [], mensajes = {}, conflictos = {} } = opciones;
  switch (resultado.estado) {
    case "ok":
      return { erroresPorCampo: {}, erroresDesconocidos: [], hecho: opciones.hecho };
    case "invalido": {
      const propios = erroresDeFormulario(resultado.errores, campos);
      for (const { campo, motivo } of resultado.errores) {
        const mensaje = mensajes[campo];
        if (mensaje === undefined || motivo !== "value_error") continue;
        if (campos.includes(campo)) propios.erroresPorCampo[campo] = mensaje;
        else return general(mensaje);
      }
      return propios;
    }
    case "conflicto": {
      const conocido = conflictos[resultado.campo];
      return conocido
        ? conErrores({ [conocido[0]]: conocido[1] })
        : general("Alguien cambió estos datos mientras tanto. Recargá la pantalla.");
    }
    case "rechazado":
      return { erroresPorCampo: {}, erroresDesconocidos: [], filas: resultado.errores };
    case "sin_permiso":
      return general(opciones.sinPermiso);
    case "sin_sesion":
      return general(MENSAJE_SIN_SESION);
    case "no_existe":
      return general("Esto ya no existe o no tenés acceso. Recargá la pantalla.");
    default:
      return general("No pudimos guardar los datos. Probá de nuevo.");
  }
}

/** El texto de un campo del formulario, sin espacios en los bordes. */
export function textoDe(datos: FormData, campo: string): string {
  const valor = datos.get(campo);
  return typeof valor === "string" ? valor.trim() : "";
}

export const MENSAJE_DE_PERIODO = "Elegí un mes.";

/** `AAAA-MM` del campo de mes, o `null` si no es un mes. */
export function mesDe(datos: FormData, campo = "periodo"): string | null {
  const texto = textoDe(datos, campo);
  return /^[0-9]{4}-(0[1-9]|1[0-2])$/.test(texto) ? texto : null;
}
