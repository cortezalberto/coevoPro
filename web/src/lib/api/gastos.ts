/**
 * Gastos, notas de crédito, cargos particulares y proveedores (6c, sobre la API del 6). Los montos llegan
 * como texto con dos decimales y los totales son los de la API: la web no suma (R07, D-046). Un monto con
 * otra forma es `fallo`, nunca un `ok` que la pantalla no sabría mostrar.
 */

import { esIdValido, pedirApi, type ResultadoApi } from "./cliente";

export type Proveedor = {
  id: string;
  complejo_id: string;
  razon_social: string;
  cuit: string;
  activo: boolean;
};

export type EstadoDelGasto = "borrador" | "sin_ia" | "en_revision" | "aprobado";

export type DatosDeFactura = {
  cuit_emisor: string | null;
  punto_de_venta: string | null;
  tipo_de_comprobante: string | null;
  numero_de_comprobante: string | null;
};

export type Gasto = DatosDeFactura & {
  id: string;
  complejo_id: string;
  proveedor_id: string | null;
  categoria_id: string;
  grupo_id: string;
  concepto: string;
  periodo: string;
  periodo_de_imputacion: string;
  tipo: "ordinario" | "extraordinario";
  importe: string;
  estado: EstadoDelGasto;
  documento_receptor: string | null;
};

export type NotaDeCredito = {
  id: string;
  complejo_id: string;
  gasto_id: string;
  importe: string;
  periodo: string;
  periodo_de_la_factura: string;
  cuit_emisor: string;
  punto_de_venta: string;
  tipo_de_comprobante: string;
  numero_de_comprobante: string;
};

export type CargoParticular = {
  id: string;
  complejo_id: string;
  unidad_id: string;
  concepto: string;
  importe: string;
  periodo: string;
  motivo: string;
  estado: "borrador" | "aprobado";
};

export type GastosAprobados = {
  periodo: string;
  total: string;
  grupos: Record<string, { total: string }>;
};

export type CargosAprobados = {
  periodo: string;
  total: string;
};

export type ObligatoriosFaltantes = {
  periodo: string;
  faltantes: Array<{ id: string; nombre: string }>;
};

const _MONTO = /^-?[0-9]+\.[0-9]{2}$/;
const _PERIODO = /^[0-9]{4}-(0[1-9]|1[0-2])$/;

function esMonto(valor: unknown): boolean {
  return typeof valor === "string" && _MONTO.test(valor);
}

async function leer<T>(
  id: string,
  resto: string,
  valida: (datos: T) => boolean,
): Promise<ResultadoApi<T>> {
  if (!esIdValido(id)) {
    return { estado: "no_existe" };
  }
  const resultado = await pedirApi<T>(`/api/complejos/${encodeURIComponent(id)}/${resto}`);
  return resultado.estado === "ok" && !valida(resultado.datos) ? { estado: "fallo" } : resultado;
}

const conImportes = (filas: Array<{ importe: string }>) =>
  Array.isArray(filas) && filas.every((fila) => esMonto(fila.importe));

export const proveedoresDelEdificio = (id: string) =>
  leer<Proveedor[]>(id, "proveedores", Array.isArray);

export const gastosDelEdificio = (id: string) => leer<Gasto[]>(id, "gastos", conImportes);

export const notasDeCreditoDelEdificio = (id: string) =>
  leer<NotaDeCredito[]>(id, "notas-de-credito", conImportes);

export const cargosDelEdificio = (id: string) =>
  leer<CargoParticular[]>(id, "cargos-particulares", conImportes);

/** Lo de un mes; `periodo` es `AAAA-MM`. */
async function leerDelPeriodo<T>(
  id: string,
  periodo: string,
  ruta: string,
  valida: (datos: T) => boolean,
): Promise<ResultadoApi<T>> {
  return _PERIODO.test(periodo)
    ? leer<T>(id, `periodos/${periodo}-01/${ruta}`, valida)
    : { estado: "no_existe" };
}

export const gastosAprobados = (id: string, periodo: string) =>
  leerDelPeriodo<GastosAprobados>(
    id,
    periodo,
    "gastos-aprobados",
    (d) => esMonto(d.total) && Object.values(d.grupos).every((grupo) => esMonto(grupo.total)),
  );

export const cargosAprobados = (id: string, periodo: string) =>
  leerDelPeriodo<CargosAprobados>(id, periodo, "cargos-aprobados", (d) => esMonto(d.total));

export const obligatoriosFaltantes = (id: string, periodo: string) =>
  leerDelPeriodo<ObligatoriosFaltantes>(id, periodo, "obligatorios-faltantes", (d) =>
    Array.isArray(d.faltantes),
  );

async function escribir<T = { id: string }>(
  id: string,
  ruta: string,
  metodo: "POST" | "PATCH",
  cuerpo?: unknown,
): Promise<ResultadoApi<T>> {
  return esIdValido(id) ? pedirApi<T>(ruta, { metodo, cuerpo }) : { estado: "no_existe" };
}

export type DatosDelGasto = DatosDeFactura & {
  proveedor_id: string | null;
  concepto: string;
  importe: string;
  periodo: string;
  categoria_id: string;
  grupo_id: string;
  tipo: string;
  documento_receptor: string | null;
};

export const crearGasto = (complejoId: string, datos: DatosDelGasto) =>
  escribir(complejoId, `/api/complejos/${complejoId}/gastos`, "POST", datos);

export const editarGasto = (gastoId: string, datos: DatosDelGasto) =>
  escribir(gastoId, `/api/gastos/${gastoId}`, "PATCH", datos);

export const aprobarGasto = (gastoId: string) =>
  escribir<unknown>(gastoId, `/api/gastos/${gastoId}/aprobar`, "POST");

export type DatosDeLaNota = {
  gasto_id: string;
  importe: string;
  periodo: string;
  cuit_emisor: string;
  punto_de_venta: string;
  tipo_de_comprobante: string;
  numero_de_comprobante: string;
};

export const crearNotaDeCredito = (datos: DatosDeLaNota) =>
  escribir(datos.gasto_id, "/api/notas-de-credito", "POST", datos);

export type DatosDelCargo = {
  unidad_id: string;
  concepto: string;
  importe: string;
  periodo: string;
  motivo: string;
};

export const crearCargo = (complejoId: string, datos: DatosDelCargo) =>
  escribir(complejoId, `/api/complejos/${complejoId}/cargos-particulares`, "POST", datos);

export const editarCargo = (cargoId: string, datos: DatosDelCargo) =>
  escribir(cargoId, `/api/cargos-particulares/${cargoId}`, "PATCH", datos);

export const aprobarCargo = (cargoId: string) =>
  escribir<unknown>(cargoId, `/api/cargos-particulares/${cargoId}/aprobar`, "POST");

/** Todo o nada: con una sola fila mala no se carga ningún cargo (`rechazado`, con el motivo de cada fila). */
export async function importarCargos(
  complejoId: string,
  periodo: string,
  archivo: File,
): Promise<ResultadoApi<{ creados: number }>> {
  if (!esIdValido(complejoId) || !_PERIODO.test(periodo)) {
    return { estado: "no_existe" };
  }
  const cuerpoMultipart = new FormData();
  cuerpoMultipart.set("archivo", archivo);
  return pedirApi<{ creados: number }>(
    `/api/complejos/${complejoId}/cargos-particulares/importar?periodo=${periodo}-01`,
    { metodo: "POST", cuerpoMultipart },
  );
}

export const crearProveedor = (complejoId: string, datos: { razon_social: string; cuit: string }) =>
  escribir(complejoId, `/api/complejos/${complejoId}/proveedores`, "POST", datos);

export const editarProveedor = (
  proveedorId: string,
  cambios: { razon_social?: string; activo?: boolean },
) => escribir(proveedorId, `/api/proveedores/${proveedorId}`, "PATCH", cambios);
