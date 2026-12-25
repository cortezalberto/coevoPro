import { beforeEach, describe, expect, it, vi } from "vitest";

const { api, revalidatePath } = vi.hoisted(() => ({
  api: {
    crearCargo: vi.fn(),
    editarCargo: vi.fn(),
    aprobarCargo: vi.fn(),
    importarCargos: vi.fn(),
  },
  revalidatePath: vi.fn(),
}));
vi.mock("../../../../lib/api/gastos", () => api);
vi.mock("next/cache", () => ({ revalidatePath }));

import { aprobarCargoAction, guardarCargoAction, importarCargosAction } from "./acciones";

const CARGO = {
  unidad_id: "u1",
  concepto: "Uso del SUM",
  importe: "15000",
  periodo: "2026-12",
  motivo: "reserva",
};

function formulario(datos: Record<string, string | File>): FormData {
  const form = new FormData();
  for (const [clave, valor] of Object.entries(datos)) form.set(clave, valor);
  return form;
}

beforeEach(() => {
  vi.resetAllMocks();
  for (const f of Object.values(api)) f.mockResolvedValue({ estado: "ok", datos: { creados: 2 } });
});

describe("acciones de cargos particulares (6c)", () => {
  it("crea y edita con el monto en texto y el primer día del mes", async () => {
    const cuerpo = { ...CARGO, importe: "15000.00", periodo: "2026-12-01" };
    await guardarCargoAction("e1", null, formulario(CARGO));
    expect(api.crearCargo).toHaveBeenCalledWith("e1", cuerpo);
    await guardarCargoAction("e1", null, formulario({ ...CARGO, cargo_id: "k1" }));
    expect(api.editarCargo).toHaveBeenCalledWith("k1", cuerpo);
  });

  it("aprueba y revalida", async () => {
    const estado = await aprobarCargoAction("e1", null, formulario({ cargo_id: "k1" }));
    expect(api.aprobarCargo).toHaveBeenCalledWith("k1");
    expect(estado?.hecho).toBe("Cargo aprobado.");
    expect(revalidatePath).toHaveBeenCalledWith("/edificios/e1/cargos-particulares");
  });

  it("importar sin archivo ni mes marca los dos campos sin llamar a la API", async () => {
    const estado = await importarCargosAction("e1", null, formulario({ periodo: "" }));
    expect(Object.keys(estado?.erroresPorCampo ?? {})).toEqual(["periodo", "archivo"]);
    expect(api.importarCargos).not.toHaveBeenCalled();
  });

  it("importar dice cuántos cargó, y si se rechaza devuelve las filas", async () => {
    const datos = { periodo: "2026-12", archivo: new File(["x"], "cargos.xlsx") };
    const bien = await importarCargosAction("e1", null, formulario(datos));
    expect(bien?.hecho).toBe("Se cargaron 2 cargos en borrador, en diciembre de 2026.");
    const errores = [{ hoja: null, fila: 4, columna: null, motivo: "falta la unidad" }];
    api.importarCargos.mockResolvedValue({ estado: "rechazado", errores });
    const mal = await importarCargosAction("e1", null, formulario(datos));
    expect(mal?.filas).toEqual(errores);
    expect(mal?.hecho).toBeUndefined();
  });
});
