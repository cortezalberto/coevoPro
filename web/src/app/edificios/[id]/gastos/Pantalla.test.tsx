/**
 * @vitest-environment jsdom
 */
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SesionDePantalla } from "../../../../componentes/SesionDePantalla";
import type { Gasto, NotaDeCredito } from "../../../../lib/api/gastos";
import { sinViolaciones } from "../../../../lib/test/accesibilidad";
import { PantallaGastos } from "./Pantalla";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

const gasto = (extra: Partial<Gasto>): Gasto => ({
  id: "g1",
  complejo_id: "e1",
  proveedor_id: null,
  categoria_id: "c1",
  grupo_id: "r1",
  concepto: "Portón",
  periodo: "2026-12-01",
  periodo_de_imputacion: "2026-12-01",
  tipo: "ordinario",
  importe: "185000.00",
  estado: "borrador",
  cuit_emisor: null,
  punto_de_venta: null,
  tipo_de_comprobante: null,
  numero_de_comprobante: null,
  documento_receptor: null,
  ...extra,
});
const CON_FACTURA = {
  cuit_emisor: "30000000015",
  punto_de_venta: "0002",
  tipo_de_comprobante: "B",
  numero_de_comprobante: "00000071",
};
const TARDIO = gasto({
  id: "g2",
  concepto: "Luminarias",
  estado: "aprobado",
  periodo: "2026-11-01",
  importe: "74300.00",
  ...CON_FACTURA,
});
const NOTA: NotaDeCredito = {
  id: "n1",
  complejo_id: "e1",
  gasto_id: "g2",
  importe: "300.00",
  periodo: "2026-12-01",
  periodo_de_la_factura: "2026-11-01",
  ...CON_FACTURA,
  tipo_de_comprobante: "NCB",
};

type Props = ComponentProps<typeof PantallaGastos>;

function pintar(
  extra: Partial<Props> = {},
  acciones = ["cargar_gastos_y_preparar_liquidacion", "ver_configuracion_del_edificio"],
) {
  const props: Props = {
    id: "e1",
    nombreEdificio: "Torre",
    cuitDelEdificio: "30000000099",
    periodo: "2026-12",
    gastos: [
      gasto({ documento_receptor: "30000000023" }),
      TARDIO,
      gasto({ id: "g3", concepto: "De otro mes", periodo: "2026-10-01" }),
    ],
    notas: [NOTA],
    // A propósito distinto de la suma: la pantalla no suma.
    aprobados: { periodo: "2026-12-01", total: "74000.01", grupos: { r1: { total: "74000.00" } } },
    faltantes: [{ id: "c2", nombre: "Seguros" }],
    proveedores: [],
    categorias: [
      {
        id: "c1",
        complejo_id: "e1",
        clave: "m",
        nombre: "Mantenimiento",
        orden: 0,
        activa: true,
        obligatorio_mensual: false,
      },
    ],
    grupos: [
      {
        id: "r1",
        administracion_id: "a",
        complejo_id: "e1",
        clave: "generales",
        nombre: "Generales",
        metodo: "coeficiente",
        es_generales: true,
        activo: true,
        modo_de_coeficientes: "del_padron",
        informe: null,
        unidades: [],
      },
    ],
    accionGuardar: vi.fn().mockResolvedValue(null),
    accionAprobar: vi.fn().mockResolvedValue(null),
    accionNota: vi.fn().mockResolvedValue(null),
    ...extra,
  };
  return render(
    <SesionDePantalla
      value={{
        administracionId: "a",
        datos: {
          persona: { nombre: "Prueba" },
          administraciones: [
            {
              id: "a",
              nombre: "A",
              acciones: { administracion: [], todos_los_edificios: acciones, por_edificio: {} },
            },
          ],
        },
      }}
    >
      <PantallaGastos {...props} />
    </SesionDePantalla>,
  );
}

describe("PantallaGastos (6c)", () => {
  it("separa pendientes y aprobados del mes, y muestra los totales de la API", async () => {
    const { container } = pintar();
    const pendientes = screen.getByRole("list", { name: "Gastos para revisar y aprobar" });
    expect(within(pendientes).getAllByRole("listitem")).toHaveLength(1);
    expect(pendientes.textContent).toContain("$ 185.000,00");
    expect(pendientes.textContent).toContain(
      "El receptor de la factura (30-00000002-3) no es el CUIT del edificio.",
    );
    const aprobados = screen.getByRole("list", { name: "Gastos aprobados" });
    expect(aprobados.textContent).toContain("Factura B 0002-00000071");
    expect(aprobados.textContent).toContain(
      "Es de noviembre de 2026, que ya se emitió: se cobra en diciembre.",
    );
    expect(aprobados.textContent).toContain(
      "Nota de crédito NCB 0002-00000071: descuenta $ 300,00 en diciembre de 2026.",
    );
    expect(screen.queryByText("De otro mes")).toBeNull();
    expect(screen.getByText("$ 74.000,01")).toBeTruthy();
    expect(screen.getByText("Seguros")).toBeTruthy();
    await sinViolaciones(container);
  });

  it("sin permiso de cargar no ofrece ningún botón de escritura", () => {
    pintar({}, ["ver_configuracion_del_edificio"]);
    expect(screen.queryByRole("button", { name: /Cargar|Aprobar|Editar/ })).toBeNull();
  });

  it("aprobar explica el efecto, avisa del receptor y manda el gasto", async () => {
    const accionAprobar = vi.fn().mockResolvedValue({
      erroresPorCampo: {},
      erroresDesconocidos: [],
      hecho: "Gasto aprobado.",
    });
    const usuario = userEvent.setup();
    pintar({ accionAprobar });
    await usuario.click(screen.getByRole("button", { name: "Aprobar Portón" }));
    const panel = screen.getByRole("dialog", { name: "Aprobar gasto" });
    expect(panel.textContent).toContain("no es el CUIT del edificio (30-00000009-9)");
    expect(panel.textContent).toContain("Una vez aprobado no se puede cambiar.");
    await usuario.click(within(panel).getByRole("button", { name: "Aprobar" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(accionAprobar.mock.calls[0]?.[1].get("gasto_id")).toBe("g1");
    expect(screen.getByRole("status").textContent).toBe("Gasto aprobado.");
    expect(document.activeElement?.textContent).toBe("Cargar gasto");
  });

  it("un error queda en su campo sin perder lo escrito, y al reabrir el panel no está", async () => {
    const accionGuardar = vi.fn().mockResolvedValue({
      erroresPorCampo: { numero_de_comprobante: "Esta factura ya está cargada en el edificio." },
      erroresDesconocidos: [],
    });
    const usuario = userEvent.setup();
    const { container } = pintar({ accionGuardar });
    await usuario.click(screen.getByRole("button", { name: "Cargar gasto" }));
    await usuario.type(screen.getByLabelText("Concepto"), "Bomba");
    await usuario.type(screen.getByLabelText("Importe total, con IVA"), "10,00");
    await usuario.selectOptions(screen.getByLabelText("Categoría"), "c1");
    await usuario.click(screen.getByRole("button", { name: "Guardar en borrador" }));
    await waitFor(() =>
      expect(screen.getByLabelText("Número").getAttribute("aria-invalid")).toBe("true"),
    );
    expect((screen.getByLabelText("Concepto") as HTMLInputElement).value).toBe("Bomba");
    expect((screen.getByLabelText("Categoría") as HTMLSelectElement).value).toBe("c1");
    await sinViolaciones(container);
    await usuario.keyboard("{Escape}");
    await usuario.click(screen.getByRole("button", { name: "Cargar gasto" }));
    expect(screen.getByLabelText("Número").getAttribute("aria-invalid")).toBe("false");
  });

  it("la nota de crédito se ofrece sólo en aprobados con factura", async () => {
    const usuario = userEvent.setup();
    pintar({ gastos: [TARDIO, gasto({ id: "g4", concepto: "Sueldo", estado: "aprobado" })] });
    const botones = screen.getAllByRole("button", { name: /Cargar nota de crédito/ });
    expect(botones).toHaveLength(1);
    await usuario.click(botones[0] as HTMLElement);
    const panel = screen.getByRole("dialog", { name: "Cargar nota de crédito" });
    expect(panel.textContent).toContain("$ 74.300,00");
    expect((screen.getByLabelText("CUIT del emisor") as HTMLInputElement).value).toBe(
      "30-00000001-5",
    );
  });
});
