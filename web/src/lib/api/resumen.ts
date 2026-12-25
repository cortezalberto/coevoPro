/**
 * Resumen del edificio (D5, tareas 4.1 y 4.2): el checklist de puesta a
 * punto y "listo para liquidar" viven en la API, nunca calculados acá.
 * `informe.suma`/`informe.diferencia` son plata (D2): si no son texto
 * decimal ASCII, el resultado es `fallo`, nunca un `ok` con un valor que
 * la pantalla no podría mostrar.
 */

import { esIdValido, esTextoDecimalAscii, pedirApi, type ResultadoApi } from "./cliente";
import type { Resumen } from "./tipos";

export async function resumenDelEdificio(id: string): Promise<ResultadoApi<Resumen>> {
  if (!esIdValido(id)) {
    return { estado: "no_existe" };
  }
  return pedirApi<Resumen>(`/api/complejos/${encodeURIComponent(id)}/resumen`, {
    camposDePlata: ["informe.suma", "informe.diferencia"],
  });
}

/**
 * Los resúmenes de "Mis edificios" en un solo pedido (D-169), por id de edificio. Uno con la plata
 * mal formada se descarta solo: los demás se muestran igual, como cuando se pedían de a uno.
 */
export async function resumenesDeMisEdificios(): Promise<Map<string, Resumen>> {
  const respuesta = await pedirApi<(Resumen & { id: string })[]>("/api/complejos/resumenes");
  if (respuesta.estado !== "ok" || !Array.isArray(respuesta.datos)) {
    return new Map();
  }
  return new Map(
    respuesta.datos
      .filter(
        ({ informe }) =>
          esTextoDecimalAscii(informe?.suma) && esTextoDecimalAscii(informe?.diferencia),
      )
      .map((resumen) => [resumen.id, resumen]),
  );
}
