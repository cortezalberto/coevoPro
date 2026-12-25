import { describe, expect, it } from "vitest";
import type { SesionVisible } from "../../../componentes/SesionDePantalla";
import { rutaDeEntrada, seccionesDelEdificio } from "./secciones";

const sesionCon = (...acciones: string[]): SesionVisible => ({
  datos: {
    persona: { nombre: "Alguien" },
    administraciones: [
      {
        id: "a",
        nombre: "A",
        acciones: { administracion: [], todos_los_edificios: [], por_edificio: { abc: acciones } },
      },
    ],
  },
  administracionId: "a",
});

describe("rutaDeEntrada", () => {
  it("el personal entra por el resumen y la vecina, que no lo puede ver, por Mis pagos", () => {
    const personal = sesionCon("ver_configuracion_del_edificio", "informar_pago");
    expect(rutaDeEntrada(personal, "abc")).toBe("/edificios/abc");
    expect(rutaDeEntrada(sesionCon("informar_pago"), "abc")).toBe("/edificios/abc/mis-pagos");
    expect(rutaDeEntrada(null, "abc")).toBe("/edificios/abc");
  });
});

describe("seccionesDelEdificio", () => {
  it("arma las doce secciones del menú con el id del edificio en cada href", () => {
    const secciones = seccionesDelEdificio("abc");
    expect(secciones.map((s) => s.clave)).toEqual([
      "resumen",
      "unidades",
      "grupos",
      "gastos",
      "cargos-particulares",
      "liquidaciones",
      "pagos",
      "mis-pagos",
      "morosidad",
      "proveedores",
      "categorias",
      "configuracion",
    ]);
    expect(secciones[0]?.href).toBe("/edificios/abc");
    expect(secciones[1]?.href).toBe("/edificios/abc/unidades");
  });

  it('agrupa en "El edificio" y "Configuración", cada sección con su ícono (enmienda 20/10)', () => {
    const secciones = seccionesDelEdificio("abc");
    expect(secciones.map((s) => [s.clave, s.grupo])).toEqual([
      ["resumen", "El edificio"],
      ["unidades", "El edificio"],
      ["grupos", "El edificio"],
      ["gastos", "Liquidación"],
      ["cargos-particulares", "Liquidación"],
      ["liquidaciones", "Liquidación"],
      ["pagos", "Liquidación"],
      ["mis-pagos", "Liquidación"],
      ["morosidad", "Liquidación"],
      ["proveedores", "Configuración"],
      ["categorias", "Configuración"],
      ["configuracion", "Configuración"],
    ]);
    expect(new Set(secciones.map((s) => s.icono)).size).toBe(12);
  });

  it("Liquidaciones lleva a la lista y sólo se pide con ver_liquidaciones, en ese edificio (H-017)", () => {
    const liquidaciones = seccionesDelEdificio("abc").find((s) => s.clave === "liquidaciones");
    expect(liquidaciones).toMatchObject({
      href: "/edificios/abc/liquidaciones",
      accion: "ver_liquidaciones",
      complejoId: "abc",
    });
  });

  it('"Pagos" se pide con confirmar_pago_informado y "Mis pagos" con informar_pago, cada uno en ese edificio (H-025, D-131)', () => {
    const secciones = seccionesDelEdificio("abc");
    expect(secciones.find((s) => s.clave === "pagos")).toMatchObject({
      etiqueta: "Pagos",
      href: "/edificios/abc/pagos",
      accion: "confirmar_pago_informado",
      complejoId: "abc",
    });
    expect(secciones.find((s) => s.clave === "mis-pagos")).toMatchObject({
      etiqueta: "Mis pagos",
      href: "/edificios/abc/mis-pagos",
      accion: "informar_pago",
      complejoId: "abc",
    });
  });
});

describe("seccionesDelEdificio, Morosidad (H-029)", () => {
  it("lleva a la pantalla y sólo se pide con ver_morosidad, en ese edificio", () => {
    const morosidad = seccionesDelEdificio("abc").find((s) => s.clave === "morosidad");
    expect(morosidad).toMatchObject({
      etiqueta: "Morosidad",
      href: "/edificios/abc/morosidad",
      grupo: "Liquidación",
      accion: "ver_morosidad",
      complejoId: "abc",
    });
  });
});

describe("seccionesDelEdificio, quién ve qué (H-026)", () => {
  it("las secciones que leen la configuración (con las tres del 6c) piden ver_configuracion_del_edificio, en ese edificio", () => {
    const secciones = seccionesDelEdificio("abc");
    for (const clave of [
      "resumen",
      "unidades",
      "grupos",
      "gastos",
      "cargos-particulares",
      "proveedores",
      "categorias",
      "configuracion",
    ]) {
      expect(secciones.find((s) => s.clave === clave)).toMatchObject({
        accion: "ver_configuracion_del_edificio",
        complejoId: "abc",
      });
    }
  });
});
