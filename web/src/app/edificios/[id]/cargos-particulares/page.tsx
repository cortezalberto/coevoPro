/** Cargos particulares del edificio, por mes (6c). Lee en paralelo y no escribe nada. */

import { datosDe, problemaDeLectura } from "../../../../componentes/problemaDeLectura";
import { edificioPorId } from "../../../../lib/api/edificios";
import { cargosAprobados, cargosDelEdificio } from "../../../../lib/api/gastos";
import { padronDelEdificio } from "../../../../lib/api/unidades";
import { periodoDeLaDireccion } from "../../../../lib/periodo";
import { mesActualEnMendoza } from "../liquidaciones/periodos";
import { aprobarCargoAction, guardarCargoAction, importarCargosAction } from "./acciones";
import { PantallaCargos } from "./Pantalla";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ periodo?: string | string[] }>;
};

export default async function PaginaCargos({ params, searchParams }: Props) {
  const { id } = await params;
  const periodo = periodoDeLaDireccion((await searchParams).periodo, mesActualEnMendoza());
  const [edificio, cargos, aprobados, padron] = await Promise.all([
    edificioPorId(id),
    cargosDelEdificio(id),
    cargosAprobados(id, periodo),
    padronDelEdificio(id),
  ]);
  const problema = problemaDeLectura([edificio, cargos, aprobados, padron], {
    queNoPuede: "ver los cargos particulares de este edificio",
    fallo: "No pudimos cargar los cargos particulares.",
  });
  if (problema) return problema;

  return (
    <PantallaCargos
      key={periodo}
      id={id}
      nombreEdificio={datosDe(edificio).nombre}
      periodo={periodo}
      cargos={datosDe(cargos)}
      total={datosDe(aprobados).total}
      unidades={datosDe(padron).unidades}
      accionGuardar={guardarCargoAction.bind(null, id)}
      accionAprobar={aprobarCargoAction.bind(null, id)}
      accionImportar={importarCargosAction.bind(null, id)}
    />
  );
}
