/**
 * Gastos, Cargos particulares y Proveedores en el navegador real (6c), contra el edificio 2801 de la API
 * falsa: a 320 y 1280 px, con axe, sin scroll horizontal y con teclado. Las capturas para comparar con las
 * maquetas se guardan sólo si `PROPTECH_CAPTURAS` dice dónde.
 */

import type { Page } from "@playwright/test";
import { sinViolacionesEnElNavegador } from "./accesibilidad";
import { anchoExcedeLaVentana, contornoDelElementoEnfocado } from "./comprobaciones";
import { GASTOS, PERIODO_DE_GASTOS } from "./escenarios-gastos";
import { expect, test } from "./prueba";
import { cookiesDeContextoDePrueba } from "./sesion-local";

const _ANCHOS = [320, 1280] as const;
const ruta = (pantalla: string) => `/edificios/${GASTOS}/${pantalla}?periodo=${PERIODO_DE_GASTOS}`;

async function revisar(page: Page, nombre: string, ancho: number): Promise<void> {
  expect(await anchoExcedeLaVentana(page), `${nombre} se desborda a ${ancho}px`).toBe(false);
  await sinViolacionesEnElNavegador(page);
  const destino = process.env.PROPTECH_CAPTURAS;
  if (destino) {
    // Los dos tamaños de las maquetas: 1440 y 390.
    const [ancha, alto] = ancho === 1280 ? [1440, 900] : [390, 844];
    await page.setViewportSize({ width: ancha as number, height: alto as number });
    await page.screenshot({
      path: `${destino}/${nombre}-${ancha}.png`,
      fullPage: !(await page.getByRole("dialog").isVisible()),
      animations: "disabled",
    });
    await page.setViewportSize({ width: ancho, height: 900 });
  }
}

for (const ancho of _ANCHOS) {
  test.describe(`6c a ${ancho}px`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.setViewportSize({ width: ancho, height: 900 });
    });

    test("gastos: lista, factura repetida y aprobar", async ({ page }) => {
      await page.goto(ruta("gastos"));
      await expect(page.getByRole("heading", { level: 1, name: "Gastos" })).toBeVisible();
      await expect(page.getByText("$ 980.000,01")).toBeVisible();
      await expect(page.getByText(/^Nota de crédito NCB 0002-00000011/)).toBeVisible();
      await revisar(page, "01-gastos", ancho);

      await page.getByRole("button", { name: "Cargar gasto" }).click();
      const panel = page.getByRole("dialog", { name: "Cargar gasto" });
      await panel.getByLabel("Concepto").fill("Reparación del portón");
      await panel.getByLabel("Importe total, con IVA").fill("185.000,00");
      await panel.getByLabel("Categoría").selectOption({ index: 1 });
      await panel.getByLabel("CUIT del emisor").fill("30-00000001-5");
      await panel.getByLabel("Punto de venta").fill("0003");
      await panel.getByLabel("Tipo de comprobante").fill("B");
      await panel.getByLabel("Número").fill("00001245");
      await panel.getByRole("button", { name: "Guardar en borrador" }).click();
      await expect(panel.getByRole("alert")).toContainText("Esta factura ya está cargada");
      await expect(panel.getByLabel("Número")).toHaveAttribute("aria-invalid", "true");
      await expect(panel.getByLabel("Concepto")).toHaveValue("Reparación del portón");
      await revisar(page, "02-cargar-gasto", ancho);
      await panel.getByLabel("Número").fill("00009999");
      await panel.getByRole("button", { name: "Guardar en borrador" }).click();
      await expect(page.getByRole("status")).toContainText("Gasto guardado en borrador");

      await page.getByRole("button", { name: "Aprobar Reparación del portón" }).click();
      const aprobar = page.getByRole("dialog", { name: "Aprobar gasto" });
      await expect(aprobar).toContainText("no es el CUIT del edificio (30-00000009-9)");
      await revisar(page, "03-aprobar-gasto", ancho);
      await aprobar.getByRole("button", { name: "Aprobar" }).click();
      await expect(page.getByRole("status")).toHaveText("Gasto aprobado.");
    });

    test("nota de crédito que supera lo que queda", async ({ page }) => {
      await page.goto(ruta("gastos"));
      await page
        .getByRole("button", { name: "Cargar nota de crédito a Cambio de luminarias" })
        .click();
      const panel = page.getByRole("dialog", { name: "Cargar nota de crédito" });
      await panel.getByLabel("Importe de la nota").fill("80000,00");
      await panel.getByLabel("Punto de venta").fill("0002");
      await panel.getByLabel("Tipo de comprobante").fill("NCB");
      await panel.getByLabel("Número").fill("00000012");
      await panel.getByRole("button", { name: "Guardar" }).click();
      await expect(panel.getByRole("alert")).toContainText(
        "Supera lo que queda de la factura: $ 70.000,00.",
      );
      await revisar(page, "04-nota-de-credito", ancho);
    });

    test("cargos particulares: lista, alta e importación rechazada", async ({ page }) => {
      await page.goto(ruta("cargos-particulares"));
      await expect(page.getByText("Motivo: acta del 02/12")).toBeVisible();
      await revisar(page, "05-cargos-particulares", ancho);

      await page.getByRole("button", { name: "Cargar cargo" }).click();
      const panel = page.getByRole("dialog", { name: "Cargar cargo" });
      await panel.getByLabel("Unidad").selectOption({ index: 1 });
      await panel.getByLabel("Concepto").fill("Uso del SUM");
      await panel.getByLabel("Importe").fill("15000,00");
      await panel.getByLabel("Motivo").fill("reserva del 12/12");
      await revisar(page, "06-cargar-cargo", ancho);
      await panel.getByRole("button", { name: "Guardar en borrador" }).click();
      await expect(page.getByRole("status")).toContainText("Cargo guardado en borrador");

      await page.getByRole("button", { name: "Importar desde Excel" }).click();
      const importar = page.getByRole("dialog", { name: "Importar cargos desde Excel" });
      await importar.getByLabel(/Archivo de Excel/).setInputFiles({
        name: "cargos.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        buffer: Buffer.from("x"),
      });
      await importar.getByRole("button", { name: "Importar" }).click();
      await expect(importar.getByRole("alert")).toContainText(
        "Fila 4: la unidad '9Z' no existe en este edificio.",
      );
      await revisar(page, "07-importar-cargos", ancho);
    });

    test("proveedores: lista y CUIT repetido", async ({ page }) => {
      await page.goto(`/edificios/${GASTOS}/proveedores`);
      await expect(page.getByText("CUIT 30-00000004-7")).toBeVisible();
      await page.getByRole("button", { name: "Agregar proveedor" }).click();
      const panel = page.getByRole("dialog", { name: "Agregar proveedor" });
      await panel.getByLabel("Razón social").fill("Herrería Los Álamos");
      await panel.getByLabel("CUIT").fill("30-00000001-5");
      await panel.getByRole("button", { name: "Guardar" }).click();
      await expect(panel.getByRole("alert")).toContainText("Ya hay un proveedor con este CUIT");
      await revisar(page, "08-proveedores", ancho);
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "Reactivar Limpieza Cuyo" }).click();
      await expect(page.getByRole("status")).toHaveText("Proveedor reactivado.");
    });

    test("categoría obligatoria y CUIT del edificio", async ({ page }) => {
      await page.goto(`/edificios/${GASTOS}/categorias`);
      await page
        .getByRole("list", { name: "Categorías de gasto" })
        .getByRole("button")
        .first()
        .click();
      const panel = page.getByRole("dialog", { name: "Editar categoría" });
      await panel.getByLabel(/Tiene que haber un gasto/).check();
      await revisar(page, "09-categorias", ancho);

      await page.goto(`/edificios/${GASTOS}`);
      await expect(page.getByText("30-00000009-9")).toBeVisible();
      await page.getByRole("button", { name: "Editar", exact: true }).click();
      await expect(page.getByLabel("CUIT del edificio (opcional)")).toHaveValue("30-00000009-9");
      await revisar(page, "10-cuit-del-edificio", ancho);
    });
  });
}

test("6c con teclado: se carga un gasto y Escape devuelve el foco", async ({ page }) => {
  await page.goto(ruta("gastos"));
  const boton = page.getByRole("button", { name: "Cargar gasto" });
  await boton.focus();
  expect(await contornoDelElementoEnfocado(page)).not.toBe("none");
  await page.keyboard.press("Enter");
  const panel = page.getByRole("dialog", { name: "Cargar gasto" });
  await expect(panel).toBeVisible();
  for (let paso = 0; paso < 20; paso += 1) {
    await page.keyboard.press("Tab");
    expect(await contornoDelElementoEnfocado(page), `Tab ${paso} sin foco visible`).not.toBe(
      "none",
    );
  }
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(boton).toBeFocused();
});

test("6c cambiar el mes lo lleva a la dirección y muestra ese mes", async ({ page }) => {
  await page.goto(ruta("gastos"));
  await page.getByLabel("Período").fill("2026-10");
  await expect(page).toHaveURL(/periodo=2026-10/);
  await expect(page.getByText("No hay gastos aprobados en octubre de 2026")).toBeVisible();
  await expect(page.getByLabel("Período")).toHaveValue("2026-10");
  await page.goBack();
  await expect(page.getByText("Sueldo del encargado")).toBeVisible();
});

test("6c el consejo ve las listas sin ningún botón de escritura", async ({
  page,
  context,
  baseURL,
}) => {
  const { session, clientUat } = cookiesDeContextoDePrueba({ sub: "user_consejo" });
  await context.addCookies([
    { name: "__session", value: session, url: baseURL as string },
    { name: "__client_uat", value: clientUat, url: baseURL as string },
  ]);
  for (const [pantalla, texto] of [
    ["gastos", "Sueldo del encargado"],
    ["cargos-particulares", "Multa por ruidos"],
    ["proveedores", "Limpieza Cuyo"],
  ] as const) {
    await page.goto(ruta(pantalla));
    await expect(page.getByText(texto)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Cargar|Aprobar|Editar|Importar|Agregar|activar/ }),
    ).toHaveCount(0);
  }
});
