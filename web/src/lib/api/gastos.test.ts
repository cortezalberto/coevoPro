import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../sesion", () => ({
  irAlIngreso: vi.fn(),
  sesionActual: vi.fn().mockResolvedValue({ token: "t", administracionId: "a", regreso: "/" }),
}));

import {
  cargosAprobados,
  crearNotaDeCredito,
  gastosAprobados,
  gastosDelEdificio,
  importarCargos,
} from "./gastos";

const ID = "00000000-0000-0000-0000-000000000001";
const pedido = vi.fn();
const responder = (cuerpo: unknown, status = 200) =>
  pedido.mockResolvedValue(new Response(JSON.stringify(cuerpo), { status }));

beforeEach(() => {
  vi.stubEnv("PROPTECH_URL_API_INTERNA", "http://api.prueba");
  vi.stubGlobal("fetch", pedido);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("cliente de gastos (6c)", () => {
  it("un importe que no es texto con dos decimales es un fallo", async () => {
    responder([{ importe: "10.00" }]);
    expect((await gastosDelEdificio(ID)).estado).toBe("ok");
    responder([{ importe: 10 }]);
    expect(await gastosDelEdificio(ID)).toEqual({ estado: "fallo" });
    responder({ total: "10.00", grupos: { g: { total: 1 } } });
    expect(await gastosAprobados(ID, "2026-12")).toEqual({ estado: "fallo" });
  });

  it("pide el período como primer día del mes; un período o un id malos ni salen", async () => {
    responder({ total: "0.00" });
    await cargosAprobados(ID, "2026-12");
    expect(pedido.mock.calls[0]?.[0]).toBe(
      `http://api.prueba/api/complejos/${ID}/periodos/2026-12-01/cargos-aprobados`,
    );
    pedido.mockClear();
    expect(await cargosAprobados(ID, "2026-13")).toEqual({ estado: "no_existe" });
    expect(await gastosDelEdificio("../x")).toEqual({ estado: "no_existe" });
    expect(pedido).not.toHaveBeenCalled();
  });

  it("las filas rechazadas de una planilla de cargos llegan con su motivo", async () => {
    responder({ detail: [{ fila: 4, motivo: "falta la unidad" }] }, 422);
    expect(await importarCargos(ID, "2026-12", new File(["x"], "c.xlsx"))).toEqual({
      estado: "rechazado",
      errores: [{ hoja: null, fila: 4, columna: null, motivo: "falta la unidad" }],
    });
  });

  it("lo que queda de la factura llega como dato, nunca como el texto de la API", async () => {
    responder(
      {
        detail: [
          {
            loc: ["body", "importe"],
            type: "supera_lo_que_queda",
            msg: "supera el tope",
            identificadores: ["70.00"],
          },
        ],
      },
      422,
    );
    const nota = {
      gasto_id: ID,
      importe: "80.00",
      periodo: "2026-12-01",
      cuit_emisor: "1",
      punto_de_venta: "1",
      tipo_de_comprobante: "NC",
      numero_de_comprobante: "1",
    };
    expect(await crearNotaDeCredito(nota)).toEqual({
      estado: "invalido",
      errores: [{ campo: "importe", motivo: "supera_lo_que_queda", identificadores: ["70.00"] }],
    });
  });
});
