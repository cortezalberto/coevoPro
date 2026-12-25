/**
 * Los anchos de la liquidación (deuda vista el 25/12/2026 al capturar las pantallas del manual): el
 * "Total" de cada unidad se lee sin desplazar la tabla, y la página nunca es más ancha que la
 * ventana. Sólo se ve con layout real.
 */

import { CICLO_EMITIDA, PRELIQUIDACION_BASE } from "./escenarios-liquidacion";
import { expect, test } from "./prueba";

for (const [estado, edificio] of [
  ["preliquidación", PRELIQUIDACION_BASE],
  ["liquidación emitida", CICLO_EMITIDA],
] as const) {
  for (const ancho of [1440, 1280, 390, 320]) {
    test(`${estado} a ${ancho} px: el total se ve y la página entra`, async ({ page }) => {
      await page.setViewportSize({ width: ancho, height: 844 });
      await page.goto(`/edificios/${edificio}/liquidaciones/2026-11`);
      const region = page.getByRole("region", { name: /^(Unidades|Lo que paga cada unidad), con/ });
      const total = region.getByRole("columnheader", { name: "Total" });
      await expect(total).toBeVisible();

      const caja = await region.boundingBox();
      const celda = await total.boundingBox();
      if (!caja || !celda) throw new Error("sin caja");
      expect(celda.x + celda.width).toBeLessThanOrEqual(caja.x + caja.width + 1);

      // En una computadora entra todo: ningún importe queda tapado por la columna fija.
      if (ancho >= 1280) {
        const sobra = await region.evaluate((e) => e.scrollWidth - e.clientWidth);
        expect(sobra).toBeLessThanOrEqual(1);
      }

      const pagina = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(pagina).toBeLessThanOrEqual(ancho);
    });
  }
}
