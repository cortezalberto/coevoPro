/** El período `AAAA-MM` de las pantallas que se miran por mes (6c). Siempre texto, nunca `Date`. */

import { periodoEnPalabras } from "./formato";

/** El de la dirección, o `porDefecto` si falta o no es un mes. */
export function periodoDeLaDireccion(valor: unknown, porDefecto: string): string {
  return typeof valor === "string" && /^2[0-9]{3}-(0[1-9]|1[0-2])$/.test(valor)
    ? valor
    : porDefecto;
}

/** `"2026-12"` o `"2026-12-01"` -> `"diciembre de 2026"`. */
export function mesYAnio(periodo: string): string {
  return periodoEnPalabras(periodo) ?? periodo;
}

/** `"2026-12"` -> `"diciembre"`. */
export function mes(periodo: string): string {
  return mesYAnio(periodo).split(" de ")[0] ?? periodo;
}
