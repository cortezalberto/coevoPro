"use server";

/** Agregar, editar, desactivar y reactivar proveedores (6c). */

import { revalidatePath } from "next/cache";
import { type EstadoDePanel, estadoDePanel, textoDe } from "../../../../lib/api/estadoDePanel";
import { crearProveedor, editarProveedor } from "../../../../lib/api/gastos";
import { cuitParaApi } from "../../../../lib/cuit";

const _SIN_PERMISO = "No podés modificar los proveedores de este edificio.";

const revalidar = (complejoId: string) => revalidatePath(`/edificios/${complejoId}/proveedores`);

/** Con `proveedor_id` cambia la razón social; sin él, agrega uno. El CUIT no se edita. */
export async function guardarProveedorAction(
  complejoId: string,
  _previo: EstadoDePanel,
  datos: FormData,
): Promise<EstadoDePanel> {
  const proveedorId = textoDe(datos, "proveedor_id");
  const razon_social = textoDe(datos, "razon_social");
  const resultado = proveedorId
    ? await editarProveedor(proveedorId, { razon_social })
    : await crearProveedor(complejoId, { razon_social, cuit: cuitParaApi(textoDe(datos, "cuit")) });
  if (resultado.estado === "ok") revalidar(complejoId);
  return estadoDePanel(resultado, {
    hecho: proveedorId ? "Proveedor actualizado." : "Proveedor agregado.",
    campos: ["razon_social", "cuit"],
    mensajes: { cuit: "Este CUIT no es válido. Son once números; revisá que estén bien." },
    conflictos: { cuit: ["cuit", "Ya hay un proveedor con este CUIT en el edificio."] },
    sinPermiso: _SIN_PERMISO,
  });
}

export async function cambiarEstadoProveedorAction(
  complejoId: string,
  _previo: EstadoDePanel,
  datos: FormData,
): Promise<EstadoDePanel> {
  const activo = textoDe(datos, "activo") === "true";
  const resultado = await editarProveedor(textoDe(datos, "proveedor_id"), { activo });
  if (resultado.estado === "ok") revalidar(complejoId);
  return estadoDePanel(resultado, {
    hecho: activo ? "Proveedor reactivado." : "Proveedor desactivado.",
    sinPermiso: _SIN_PERMISO,
  });
}
