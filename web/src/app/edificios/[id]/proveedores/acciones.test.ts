import { beforeEach, describe, expect, it, vi } from "vitest";

const { api, revalidatePath } = vi.hoisted(() => ({
  api: { crearProveedor: vi.fn(), editarProveedor: vi.fn() },
  revalidatePath: vi.fn(),
}));
vi.mock("../../../../lib/api/gastos", () => api);
vi.mock("next/cache", () => ({ revalidatePath }));

import { cambiarEstadoProveedorAction, guardarProveedorAction } from "./acciones";

function formulario(datos: Record<string, string>): FormData {
  const form = new FormData();
  for (const [clave, valor] of Object.entries(datos)) form.set(clave, valor);
  return form;
}

beforeEach(() => {
  vi.resetAllMocks();
  for (const f of Object.values(api)) f.mockResolvedValue({ estado: "ok", datos: { id: "p1" } });
});

describe("acciones de proveedores (6c)", () => {
  it("agrega con el CUIT sin guiones; editar manda sólo la razón social", async () => {
    const datos = { razon_social: " Los Álamos ", cuit: "30-00000001-5" };
    await guardarProveedorAction("e1", null, formulario(datos));
    expect(api.crearProveedor).toHaveBeenCalledWith("e1", {
      razon_social: "Los Álamos",
      cuit: "30000000015",
    });
    await guardarProveedorAction("e1", null, formulario({ ...datos, proveedor_id: "p1" }));
    expect(api.editarProveedor).toHaveBeenCalledWith("p1", { razon_social: "Los Álamos" });
  });

  it.each([
    [{ estado: "conflicto", campo: "cuit" }, "Ya hay un proveedor con este CUIT en el edificio."],
    [
      { estado: "invalido", errores: [{ campo: "cuit", motivo: "value_error" }] },
      "Este CUIT no es válido. Son once números; revisá que estén bien.",
    ],
  ])("el error del CUIT va a su campo (%o)", async (resultado, mensaje) => {
    api.crearProveedor.mockResolvedValue(resultado);
    const estado = await guardarProveedorAction(
      "e1",
      null,
      formulario({ razon_social: "X", cuit: "1" }),
    );
    expect(estado?.erroresPorCampo).toEqual({ cuit: mensaje });
  });

  it("desactivar y reactivar mandan sólo el estado", async () => {
    await cambiarEstadoProveedorAction(
      "e1",
      null,
      formulario({ proveedor_id: "p1", activo: "false" }),
    );
    expect(api.editarProveedor).toHaveBeenLastCalledWith("p1", { activo: false });
  });
});
