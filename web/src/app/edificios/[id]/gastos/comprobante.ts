import type { Gasto } from "../../../../lib/api/gastos";

/** `"B 0003-00001245"`, o `null` si el comprobante no se cargó. */
export function numeroDeComprobante(
  c: Pick<Gasto, "punto_de_venta" | "tipo_de_comprobante" | "numero_de_comprobante">,
): string | null {
  return c.numero_de_comprobante === null
    ? null
    : `${c.tipo_de_comprobante} ${c.punto_de_venta}-${c.numero_de_comprobante}`;
}

/** El receptor de la factura es otro que el edificio (R12): avisa, nunca frena. */
export function receptorDistinto(gasto: Gasto, cuitDelEdificio: string | null): boolean {
  return (
    gasto.documento_receptor !== null &&
    cuitDelEdificio !== null &&
    gasto.documento_receptor !== cuitDelEdificio
  );
}
