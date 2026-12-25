import { describe, expect, it } from "vitest";
import { mes, mesYAnio, periodoDeLaDireccion } from "./periodo";

describe("período de la dirección (6c)", () => {
  it.each([
    ["2026-12", "2026-12"],
    ["2026-13", "2026-01"],
    ["cualquiera", "2026-01"],
    [["2026-12", "2026-11"], "2026-01"],
    [undefined, "2026-01"],
  ])("%o queda en %s", (valor, esperado) => {
    expect(periodoDeLaDireccion(valor, "2026-01")).toBe(esperado);
  });

  it("nombra el mes sin correrlo por la zona horaria", () => {
    expect(mesYAnio("2026-12-01")).toBe("diciembre de 2026");
    expect(mesYAnio("2026-01")).toBe("enero de 2026");
    expect(mes("2026-12")).toBe("diciembre");
  });
});
