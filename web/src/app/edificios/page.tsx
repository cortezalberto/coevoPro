/**
 * "Mis edificios" (D1, D5, D11, tarea 4.1): lee la lista y, en paralelo, los
 * resúmenes de todos los edificios en un solo pedido (D-169) para la columna
 * de estados — ninguna regla de negocio se calcula acá.
 */

import { ErrorDePantalla } from "../../componentes/ErrorDePantalla";
import { Estados } from "../../componentes/Estados";
import { listaDeEdificios } from "../../lib/api/edificios";
import { resumenesDeMisEdificios } from "../../lib/api/resumen";
import { crearEdificioAction } from "./acciones";
import { type EdificioConEstado, PantallaMisEdificios } from "./Pantalla";

/**
 * SIN esto, Next.js intenta pre-renderizar esta ruta en `next build`
 * porque no tiene segmento dinámico (`[id]`), y la cachea como página
 * estática con lo que haya dado el `fetch` en ESE momento del build —
 * antes de que la API (o la API falsa) esté levantada. Gotcha real, visto
 * en Playwright (bloque C, 4.1): `next start` servía para siempre "No
 * pudimos cargar tus edificios.", la respuesta congelada de un `fetch`
 * fallido en build time, sin volver a pedir nada en ningún request real.
 * Las rutas `/edificios/[id]/...` no lo necesitan: el segmento dinámico
 * ya las vuelve dinámicas por sí solo.
 */
export const dynamic = "force-dynamic";

export default async function PaginaMisEdificios() {
  const [lista, resumenes] = await Promise.all([listaDeEdificios(), resumenesDeMisEdificios()]);

  if (lista.estado === "sin_sesion") {
    return <Estados tipo="sinSesion" />;
  }
  if (lista.estado !== "ok") {
    return <ErrorDePantalla mensaje="No pudimos cargar tus edificios." />;
  }

  const edificios: EdificioConEstado[] = lista.datos.map((edificio) => {
    const resumen = resumenes.get(edificio.id);
    if (!resumen) {
      return {
        id: edificio.id,
        nombre: edificio.nombre,
        localidad: edificio.localidad,
        cantidadUnidades: null,
        estadoCoeficientes: null,
        diferencia: null,
        estadoMigracion: null,
      };
    }
    return {
      id: edificio.id,
      nombre: edificio.nombre,
      localidad: edificio.localidad,
      cantidadUnidades: resumen.cantidad_unidades,
      estadoCoeficientes: resumen.informe.estado,
      diferencia: resumen.informe.diferencia,
      estadoMigracion: resumen.estado_migracion,
      pasosHechos: Object.values(resumen.pasos).filter((paso) => paso === "hecho").length,
      listoParaLiquidar: resumen.listo_para_liquidar,
    };
  });

  return <PantallaMisEdificios edificios={edificios} accionCrear={crearEdificioAction} />;
}
