/** Las pantallas que leen varias cosas a la vez (6c): el estado que corresponde al primer pedido que no
 * salió bien, o `null` si salieron todos. */

import type { ReactNode } from "react";
import type { ResultadoApi } from "../lib/api/cliente";
import { ErrorDePantalla } from "./ErrorDePantalla";
import { Estados } from "./Estados";

export function problemaDeLectura(
  resultados: ResultadoApi<unknown>[],
  textos: { queNoPuede: string; fallo: string },
): ReactNode | null {
  const problema = resultados.find((resultado) => resultado.estado !== "ok");
  if (problema === undefined) return null;
  if (problema.estado === "sin_sesion") return <Estados tipo="sinSesion" />;
  if (problema.estado === "no_existe") return <Estados tipo="noExiste" />;
  if (problema.estado === "sin_permiso") {
    return (
      <Estados
        tipo="sinPermiso"
        queNoPuede={textos.queNoPuede}
        permisoFaltante={problema.permiso}
      />
    );
  }
  return <ErrorDePantalla mensaje={textos.fallo} />;
}

/** Los datos de un resultado que ya pasó por `problemaDeLectura`. */
export function datosDe<T>(resultado: ResultadoApi<T>): T {
  if (resultado.estado !== "ok") throw new Error("se leyó un resultado sin datos");
  return resultado.datos;
}
