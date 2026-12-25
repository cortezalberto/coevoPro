/** Proveedores del edificio (6c). */

import { datosDe, problemaDeLectura } from "../../../../componentes/problemaDeLectura";
import { edificioPorId } from "../../../../lib/api/edificios";
import { proveedoresDelEdificio } from "../../../../lib/api/gastos";
import { cambiarEstadoProveedorAction, guardarProveedorAction } from "./acciones";
import { PantallaProveedores } from "./Pantalla";

type Props = { params: Promise<{ id: string }> };

export default async function PaginaProveedores({ params }: Props) {
  const { id } = await params;
  const [edificio, proveedores] = await Promise.all([
    edificioPorId(id),
    proveedoresDelEdificio(id),
  ]);
  const problema = problemaDeLectura([edificio, proveedores], {
    queNoPuede: "ver los proveedores de este edificio",
    fallo: "No pudimos cargar los proveedores.",
  });
  if (problema) return problema;

  return (
    <PantallaProveedores
      id={id}
      nombreEdificio={datosDe(edificio).nombre}
      proveedores={datosDe(proveedores)}
      accionGuardar={guardarProveedorAction.bind(null, id)}
      accionEstado={cambiarEstadoProveedorAction.bind(null, id)}
    />
  );
}
