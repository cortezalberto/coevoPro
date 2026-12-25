"use server";

/** Cargar, editar y aprobar un gasto, y cargar una nota de crédito (6c). La primera se liga al edificio
 * con `.bind` desde `page.tsx`; las demás toman el id del formulario y la API controla su alcance. */

import { revalidatePath } from "next/cache";
import {
  conErrores,
  type EstadoDePanel,
  estadoDePanel,
  MENSAJE_DE_PERIODO,
  mesDe,
  textoDe,
} from "../../../../lib/api/estadoDePanel";
import {
  aprobarGasto,
  crearGasto,
  crearNotaDeCredito,
  editarGasto,
} from "../../../../lib/api/gastos";
import { cuitParaApi } from "../../../../lib/cuit";
import { montoArgentinoParaApi } from "../../../../lib/formato";
import { mesYAnio } from "../../../../lib/periodo";

const _CAMPOS_DE_FACTURA = [
  "cuit_emisor",
  "punto_de_venta",
  "tipo_de_comprobante",
  "numero_de_comprobante",
] as const;

const _CAMPOS = [
  "proveedor_id",
  "concepto",
  "importe",
  "periodo",
  "categoria_id",
  "grupo_id",
  "tipo",
  ..._CAMPOS_DE_FACTURA,
  "documento_receptor",
];

const _IMPORTE = "Escribí un importe mayor a cero, por ejemplo 1.234,50.";
const _SIN_PERMISO = "No podés cargar ni aprobar gastos en este edificio.";
const _YA_APROBADO = "Este gasto ya está aprobado: no se puede cambiar.";

function leerFactura(datos: FormData) {
  return {
    cuit_emisor: cuitParaApi(textoDe(datos, "cuit_emisor")),
    punto_de_venta: textoDe(datos, "punto_de_venta"),
    tipo_de_comprobante: textoDe(datos, "tipo_de_comprobante"),
    numero_de_comprobante: textoDe(datos, "numero_de_comprobante"),
  };
}

/** Guarda el gasto: con `gasto_id` lo edita, sin él lo crea en borrador. */
export async function guardarGastoAction(
  complejoId: string,
  _previo: EstadoDePanel,
  datos: FormData,
): Promise<EstadoDePanel> {
  const factura = leerFactura(datos);
  const periodo = mesDe(datos);
  const errores: Record<string, string> = {};
  const vacios = _CAMPOS_DE_FACTURA.filter((campo) => factura[campo] === "");
  if (vacios.length > 0 && vacios.length < _CAMPOS_DE_FACTURA.length) {
    for (const campo of vacios) errores[campo] = "Completalo, o dejá vacíos los cuatro.";
  }
  if (periodo === null) errores.periodo = MENSAJE_DE_PERIODO;
  if (Object.keys(errores).length > 0) return conErrores(errores);

  const gastoId = textoDe(datos, "gasto_id");
  const cuerpo = {
    proveedor_id: textoDe(datos, "proveedor_id") || null,
    concepto: textoDe(datos, "concepto"),
    importe: montoArgentinoParaApi(textoDe(datos, "importe")),
    periodo: `${periodo}-01`,
    categoria_id: textoDe(datos, "categoria_id"),
    grupo_id: textoDe(datos, "grupo_id"),
    tipo: textoDe(datos, "tipo"),
    cuit_emisor: factura.cuit_emisor || null,
    punto_de_venta: factura.punto_de_venta || null,
    tipo_de_comprobante: factura.tipo_de_comprobante || null,
    numero_de_comprobante: factura.numero_de_comprobante || null,
    documento_receptor: cuitParaApi(textoDe(datos, "documento_receptor")) || null,
  };
  const resultado = gastoId
    ? await editarGasto(gastoId, cuerpo)
    : await crearGasto(complejoId, cuerpo);
  if (resultado.estado === "ok") revalidatePath(`/edificios/${complejoId}/gastos`);
  return estadoDePanel(resultado, {
    hecho: gastoId
      ? "Gasto actualizado."
      : `Gasto guardado en borrador, en ${mesYAnio(cuerpo.periodo)}.`,
    campos: _CAMPOS,
    mensajes: {
      importe: _IMPORTE,
      estado: _YA_APROBADO,
      grupo_id: "Este grupo está desactivado o ya no existe. Elegí otro.",
      factura: "No se puede quitar la factura de un gasto que tiene notas de crédito.",
    },
    conflictos: {
      factura: ["numero_de_comprobante", "Esta factura ya está cargada en el edificio."],
    },
    sinPermiso: _SIN_PERMISO,
  });
}

export async function aprobarGastoAction(
  complejoId: string,
  _previo: EstadoDePanel,
  datos: FormData,
): Promise<EstadoDePanel> {
  const resultado = await aprobarGasto(textoDe(datos, "gasto_id"));
  if (resultado.estado === "ok") revalidatePath(`/edificios/${complejoId}/gastos`);
  return estadoDePanel(resultado, { hecho: "Gasto aprobado.", sinPermiso: _SIN_PERMISO });
}

export async function cargarNotaAction(
  complejoId: string,
  _previo: EstadoDePanel,
  datos: FormData,
): Promise<EstadoDePanel> {
  const periodo = mesDe(datos);
  if (periodo === null) return conErrores({ periodo: MENSAJE_DE_PERIODO });
  const resultado = await crearNotaDeCredito({
    gasto_id: textoDe(datos, "gasto_id"),
    importe: montoArgentinoParaApi(textoDe(datos, "importe")),
    periodo: `${periodo}-01`,
    ...leerFactura(datos),
  });
  if (resultado.estado === "ok") revalidatePath(`/edificios/${complejoId}/gastos`);
  return estadoDePanel(resultado, {
    hecho: "Nota de crédito cargada.",
    campos: ["importe", "periodo", ..._CAMPOS_DE_FACTURA],
    mensajes: { importe: _IMPORTE },
    conflictos: {
      factura: ["numero_de_comprobante", "Este comprobante ya está cargado en el edificio."],
    },
    sinPermiso: _SIN_PERMISO,
  });
}
