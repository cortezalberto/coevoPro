import { describe, expect, it } from "vitest";
import { cuitConGuiones, cuitParaApi } from "./cuit";

describe("cuit", () => {
  it("se muestra con guiones sólo si son once dígitos", () => {
    expect(cuitConGuiones("30000000015")).toBe("30-00000001-5");
    expect(cuitConGuiones("12345678")).toBe("12345678");
    expect(cuitConGuiones("AB-1")).toBe("AB-1");
  });

  it("viaja sin guiones, puntos ni espacios; otro documento queda como se escribió", () => {
    expect(cuitParaApi(" 30-00000001-5 ")).toBe("30000000015");
    expect(cuitParaApi("12.345.678")).toBe("12345678");
    expect(cuitParaApi("PAS AB-123")).toBe("PAS AB-123");
    expect(cuitParaApi("  ")).toBe("");
  });
});
