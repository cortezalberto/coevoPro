import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const api = vi.hoisted(() => ({
  edificioPorId: vi.fn(),
  preliquidacionDelPeriodo: vi.fn(),
  liquidacionesDelEdificio: vi.fn(),
  liquidacionEmitida: vi.fn(),
  documentosDeLaLiquidacion: vi.fn(),
}));

vi.mock("../../../../../lib/api/edificios", () => ({ edificioPorId: api.edificioPorId }));
vi.mock("../../../../../lib/api/liquidaciones", () => ({
  preliquidacionDelPeriodo: api.preliquidacionDelPeriodo,
  liquidacionesDelEdificio: api.liquidacionesDelEdificio,
  liquidacionEmitida: api.liquidacionEmitida,
}));
vi.mock("../../../../../lib/api/documentos", () => ({
  documentosDeLaLiquidacion: api.documentosDeLaLiquidacion,
}));
vi.mock("./acciones", () => ({ emitirLiquidacionAction: vi.fn() }));
vi.mock("./cargos", () => ({ cargoCobradoDeMenosAction: vi.fn() }));
vi.mock("./ciclo", () => ({
  anularLiquidacionAction: vi.fn(),
  distribuirLiquidacionAction: vi.fn(),
}));
vi.mock("./accionesDeDocumentos", () => ({
  descargarDocumentoAction: vi.fn(),
  reprocesarDocumentosAction: vi.fn(),
}));

import { Estados } from "../../../../../componentes/Estados";
import { PantallaLiquidacionEmitida } from "./Pantalla";
import Pagina from "./page";

const abrir = async () =>
  (await Pagina({ params: Promise.resolve({ id: "e1", periodo: "2026-11" }) })) as ReactElement<{
    tipo?: string;
  }>;

/** El contador y el consejo ven las liquidaciones, pero no pueden prepararlas (403). */
describe("abrir un período sin permiso para preparar", () => {
  beforeEach(() => {
    api.edificioPorId.mockResolvedValue({ estado: "ok", datos: { nombre: "Torre Ficticia" } });
    api.preliquidacionDelPeriodo.mockResolvedValue({
      estado: "sin_permiso",
      permiso: "cargar_gastos_y_preparar_liquidacion",
    });
    api.liquidacionEmitida.mockResolvedValue({ estado: "no_existe" });
    api.documentosDeLaLiquidacion.mockResolvedValue({ estado: "no_existe" });
  });

  it("si ya se emitió, muestra la liquidación emitida", async () => {
    api.liquidacionesDelEdificio.mockResolvedValue({
      estado: "ok",
      datos: [{ liquidacion_id: "l1", periodo: "2026-11-01", estado: "emitida", total: "1.00" }],
    });
    expect((await abrir()).type).toBe(PantallaLiquidacionEmitida);
  });

  it("si no se emitió, dice qué no puede hacer", async () => {
    api.liquidacionesDelEdificio.mockResolvedValue({ estado: "ok", datos: [] });
    const pantalla = await abrir();
    expect(pantalla.type).toBe(Estados);
    expect(pantalla.props.tipo).toBe("sinPermiso");
  });
});
