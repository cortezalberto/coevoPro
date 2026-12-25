import { beforeEach, describe, expect, it, vi } from "vitest";

const { api, revalidatePath } = vi.hoisted(() => ({
  api: {
    crearGasto: vi.fn(),
    editarGasto: vi.fn(),
    aprobarGasto: vi.fn(),
    crearNotaDeCredito: vi.fn(),
  },
  revalidatePath: vi.fn(),
}));
vi.mock("../../../../lib/api/gastos", () => api);
vi.mock("next/cache", () => ({ revalidatePath }));

import { aprobarGastoAction, cargarNotaAction, guardarGastoAction } from "./acciones";

const EDIFICIO = "e1";
const FACTURA = {
  cuit_emisor: "30-00000001-5",
  punto_de_venta: "0003",
  tipo_de_comprobante: "B",
  numero_de_comprobante: "00001245",
};
const BASE = {
  proveedor_id: "",
  concepto: " Portón ",
  importe: "185.000,5",
  periodo: "2026-12",
  categoria_id: "c1",
  grupo_id: "g1",
  tipo: "ordinario",
  documento_receptor: "",
};

function formulario(datos: Record<string, string>): FormData {
  const form = new FormData();
  for (const [clave, valor] of Object.entries(datos)) form.set(clave, valor);
  return form;
}

beforeEach(() => {
  vi.resetAllMocks();
  for (const f of Object.values(api)) f.mockResolvedValue({ estado: "ok", datos: { id: "x" } });
});

describe("guardarGastoAction (6c)", () => {
  it("crea en borrador: monto en texto, primer día del mes, y null en lo que quedó vacío", async () => {
    const estado = await guardarGastoAction(EDIFICIO, null, formulario(BASE));
    expect(api.crearGasto).toHaveBeenCalledWith(EDIFICIO, {
      proveedor_id: null,
      concepto: "Portón",
      importe: "185000.50",
      periodo: "2026-12-01",
      categoria_id: "c1",
      grupo_id: "g1",
      tipo: "ordinario",
      cuit_emisor: null,
      punto_de_venta: null,
      tipo_de_comprobante: null,
      numero_de_comprobante: null,
      documento_receptor: null,
    });
    expect(estado?.hecho).toBe("Gasto guardado en borrador, en diciembre de 2026.");
    expect(revalidatePath).toHaveBeenCalledWith(`/edificios/${EDIFICIO}/gastos`);
  });

  it("con gasto_id edita ese gasto; los CUIT viajan sin guiones", async () => {
    const datos = { ...BASE, ...FACTURA, documento_receptor: "30-00000002-3", gasto_id: "g9" };
    await guardarGastoAction(EDIFICIO, null, formulario(datos));
    expect(api.crearGasto).not.toHaveBeenCalled();
    expect(api.editarGasto).toHaveBeenCalledWith(
      "g9",
      expect.objectContaining({ cuit_emisor: "30000000015", documento_receptor: "30000000023" }),
    );
  });

  it("una factura a medias marca cada dato que falta y no llama a la API", async () => {
    const estado = await guardarGastoAction(
      EDIFICIO,
      null,
      formulario({ ...BASE, punto_de_venta: "0003", periodo: "" }),
    );
    expect(Object.keys(estado?.erroresPorCampo ?? {}).sort()).toEqual([
      "cuit_emisor",
      "numero_de_comprobante",
      "periodo",
      "tipo_de_comprobante",
    ]);
    expect(api.crearGasto).not.toHaveBeenCalled();
  });

  it("la factura repetida se marca en el número y no revalida", async () => {
    api.crearGasto.mockResolvedValue({ estado: "conflicto", campo: "factura" });
    const estado = await guardarGastoAction(EDIFICIO, null, formulario({ ...BASE, ...FACTURA }));
    expect(estado).toEqual({
      erroresPorCampo: {
        numero_de_comprobante: "Esta factura ya está cargada en el edificio.",
      },
      erroresDesconocidos: [],
    });
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("si otro lo aprobó mientras tanto, lo dice", async () => {
    api.editarGasto.mockResolvedValue({
      estado: "invalido",
      errores: [{ campo: "estado", motivo: "value_error" }],
    });
    const estado = await guardarGastoAction(
      EDIFICIO,
      null,
      formulario({ ...BASE, gasto_id: "g9" }),
    );
    expect(estado?.erroresDesconocidos).toEqual([
      "Este gasto ya está aprobado: no se puede cambiar.",
    ]);
  });
});

describe("cargarNotaAction y aprobarGastoAction (6c)", () => {
  const NOTA = { gasto_id: "g9", importe: "80000,00", periodo: "2026-12", ...FACTURA };

  it("la nota que supera la factura dice cuánto queda, en el importe", async () => {
    api.crearNotaDeCredito.mockResolvedValue({
      estado: "invalido",
      errores: [{ campo: "importe", motivo: "supera_lo_que_queda", identificadores: ["74300.00"] }],
    });
    const estado = await cargarNotaAction(EDIFICIO, null, formulario(NOTA));
    expect(estado?.erroresPorCampo).toEqual({
      importe: "Supera lo que queda de la factura: $\u00a074.300,00.",
    });
  });

  it("manda la nota con su gasto", async () => {
    await cargarNotaAction(EDIFICIO, null, formulario(NOTA));
    expect(api.crearNotaDeCredito).toHaveBeenCalledWith({
      ...FACTURA,
      gasto_id: "g9",
      importe: "80000.00",
      periodo: "2026-12-01",
      cuit_emisor: "30000000015",
    });
  });

  it("aprobar sin permiso no revalida y lo explica", async () => {
    api.aprobarGasto.mockResolvedValue({ estado: "sin_permiso", permiso: "x" });
    const estado = await aprobarGastoAction(EDIFICIO, null, formulario({ gasto_id: "g9" }));
    expect(estado?.erroresDesconocidos).toEqual([
      "No podés cargar ni aprobar gastos en este edificio.",
    ]);
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
