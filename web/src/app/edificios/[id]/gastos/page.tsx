/** Gastos del edificio, por mes (6c). Lee todo en paralelo y no escribe nada: abrir la pantalla es sólo
 * mirar. El CUIT del edificio (para avisar de un receptor distinto) sale del resumen. */

import { datosDe, problemaDeLectura } from "../../../../componentes/problemaDeLectura";
import { categoriasDelEdificio } from "../../../../lib/api/categorias";
import {
  gastosAprobados,
  gastosDelEdificio,
  notasDeCreditoDelEdificio,
  obligatoriosFaltantes,
  proveedoresDelEdificio,
} from "../../../../lib/api/gastos";
import { gruposDelEdificio } from "../../../../lib/api/grupos";
import { resumenDelEdificio } from "../../../../lib/api/resumen";
import { periodoDeLaDireccion } from "../../../../lib/periodo";
import { mesActualEnMendoza } from "../liquidaciones/periodos";
import { aprobarGastoAction, cargarNotaAction, guardarGastoAction } from "./acciones";
import { PantallaGastos } from "./Pantalla";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ periodo?: string | string[] }>;
};

export default async function PaginaGastos({ params, searchParams }: Props) {
  const { id } = await params;
  const periodo = periodoDeLaDireccion((await searchParams).periodo, mesActualEnMendoza());
  const [gastos, notas, aprobados, faltantes, proveedores, categorias, grupos, resumen] =
    await Promise.all([
      gastosDelEdificio(id),
      notasDeCreditoDelEdificio(id),
      gastosAprobados(id, periodo),
      obligatoriosFaltantes(id, periodo),
      proveedoresDelEdificio(id),
      categoriasDelEdificio(id),
      gruposDelEdificio(id),
      resumenDelEdificio(id),
    ]);
  const problema = problemaDeLectura(
    [gastos, notas, aprobados, faltantes, proveedores, categorias, grupos, resumen],
    { queNoPuede: "ver los gastos de este edificio", fallo: "No pudimos cargar los gastos." },
  );
  if (problema) return problema;

  return (
    <PantallaGastos
      key={periodo}
      id={id}
      nombreEdificio={datosDe(resumen).nombre}
      cuitDelEdificio={datosDe(resumen).cuit}
      periodo={periodo}
      gastos={datosDe(gastos)}
      notas={datosDe(notas)}
      aprobados={datosDe(aprobados)}
      faltantes={datosDe(faltantes).faltantes}
      proveedores={datosDe(proveedores)}
      categorias={datosDe(categorias)}
      grupos={datosDe(grupos)}
      accionGuardar={guardarGastoAction.bind(null, id)}
      accionAprobar={aprobarGastoAction.bind(null, id)}
      accionNota={cargarNotaAction.bind(null, id)}
    />
  );
}
