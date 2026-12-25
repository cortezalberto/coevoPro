"use server";

/** Cargar, editar, aprobar e importar cargos particulares (6c). */

import { revalidatePath } from "next/cache";
import {
  conErrores,
  type EstadoDePanel,
  estadoDePanel,
  MENSAJE_DE_PERIODO,
  mesDe,
  textoDe,
} from "../../../../lib/api/estadoDePanel";
import { aprobarCargo, crearCargo, editarCargo, importarCargos } from "../../../../lib/api/gastos";
import { montoArgentinoParaApi } from "../../../../lib/formato";
import { mesYAnio } from "../../../../lib/periodo";

const _SIN_PERMISO = "No podés cargar ni aprobar cargos en este edificio.";

const revalidar = (complejoId: string) =>
  revalidatePath(`/edificios/${complejoId}/cargos-particulares`);

/** Guarda el cargo: con `cargo_id` lo edita, sin él lo crea en borrador. */
export async function guardarCargoAction(
  complejoId: string,
  _previo: EstadoDePanel,
  datos: FormData,
): Promise<EstadoDePanel> {
  const periodo = mesDe(datos);
  if (periodo === null) return conErrores({ periodo: MENSAJE_DE_PERIODO });
  const cargoId = textoDe(datos, "cargo_id");
  const cuerpo = {
    unidad_id: textoDe(datos, "unidad_id"),
    concepto: textoDe(datos, "concepto"),
    importe: montoArgentinoParaApi(textoDe(datos, "importe")),
    periodo: `${periodo}-01`,
    motivo: textoDe(datos, "motivo"),
  };
  const resultado = cargoId
    ? await editarCargo(cargoId, cuerpo)
    : await crearCargo(complejoId, cuerpo);
  if (resultado.estado === "ok") revalidar(complejoId);
  return estadoDePanel(resultado, {
    hecho: cargoId ? "Cargo actualizado." : `Cargo guardado en borrador, en ${mesYAnio(periodo)}.`,
    campos: Object.keys(cuerpo),
    mensajes: {
      importe: "Escribí un importe mayor a cero, por ejemplo 1.234,50.",
      estado: "Este cargo ya está aprobado: no se puede cambiar.",
    },
    sinPermiso: _SIN_PERMISO,
  });
}

export async function aprobarCargoAction(
  complejoId: string,
  _previo: EstadoDePanel,
  datos: FormData,
): Promise<EstadoDePanel> {
  const resultado = await aprobarCargo(textoDe(datos, "cargo_id"));
  if (resultado.estado === "ok") revalidar(complejoId);
  return estadoDePanel(resultado, { hecho: "Cargo aprobado.", sinPermiso: _SIN_PERMISO });
}

export async function importarCargosAction(
  complejoId: string,
  _previo: EstadoDePanel,
  datos: FormData,
): Promise<EstadoDePanel> {
  const archivo = datos.get("archivo");
  const periodo = mesDe(datos);
  const errores: Record<string, string> = {};
  if (periodo === null) errores.periodo = MENSAJE_DE_PERIODO;
  if (!(archivo instanceof File) || archivo.size === 0) {
    errores.archivo = "Elegí el archivo de Excel.";
  }
  if (periodo === null || !(archivo instanceof File) || Object.keys(errores).length > 0) {
    return conErrores(errores);
  }
  const resultado = await importarCargos(complejoId, periodo, archivo);
  if (resultado.estado === "ok") revalidar(complejoId);
  const creados = resultado.estado === "ok" ? resultado.datos.creados : 0;
  return estadoDePanel(resultado, {
    hecho: `${creados === 1 ? "Se cargó 1 cargo" : `Se cargaron ${creados} cargos`} en borrador, en ${mesYAnio(periodo)}.`,
    campos: ["periodo", "archivo"],
    mensajes: { archivo: "No pudimos leer el archivo. Tiene que ser una planilla .xlsx." },
    sinPermiso: _SIN_PERMISO,
  });
}
