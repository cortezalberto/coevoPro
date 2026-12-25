/**
 * Gastos, cargos particulares y proveedores (6c), a pedido de la API falsa: un solo edificio (2801), con
 * los datos inventados de las maquetas aprobadas. Contesta como la API real y no guarda nada: cada pedido
 * arranca de los mismos datos, así las pruebas corren en paralelo.
 */

import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const GASTOS = "00000000-0000-0000-0000-000000002801";
/** El que ve `user_consejo`: sólo lectura. */
export const ACCIONES_DEL_CONSEJO_EN_GASTOS: Record<string, string[]> = {
  [GASTOS]: ["ver_configuracion_del_edificio"],
};
export const CUIT_DEL_EDIFICIO = "30000000099";
export const PERIODO_DE_GASTOS = "2026-12";

const _FIXTURES = join(dirname(fileURLToPath(import.meta.url)), "../src/lib/api/fixtures");
const fixture = (nombre: string) =>
  JSON.parse(readFileSync(join(_FIXTURES, `${nombre}.json`), "utf-8"));

const _CATEGORIAS: Array<{ id: string }> = fixture("categorias");
const _GRUPOS: Array<{ id: string }> = fixture("grupos");
const _UNIDADES: Array<{ id: string }> = fixture("unidades").unidades;

const idDe = (numero: number) => `00000000-0000-0000-0000-0000000280${numero}`;

const _PROVEEDORES = [
  ["Electricidad Andina", "30000000047", true],
  ["Herrería Los Álamos", "30000000015", true],
  ["Limpieza Cuyo", "30000000051", false],
].map(([razon_social, cuit, activo], posicion) => ({
  id: idDe(10 + posicion),
  complejo_id: GASTOS,
  razon_social,
  cuit,
  activo,
}));

const _SIN_FACTURA = {
  cuit_emisor: null,
  punto_de_venta: null,
  tipo_de_comprobante: null,
  numero_de_comprobante: null,
  documento_receptor: null,
};

function gasto(numero: number, extra: Record<string, unknown>) {
  return {
    id: idDe(numero),
    complejo_id: GASTOS,
    proveedor_id: null,
    categoria_id: _CATEGORIAS[0]?.id,
    grupo_id: _GRUPOS[0]?.id,
    periodo: "2026-12-01",
    periodo_de_imputacion: "2026-12-01",
    tipo: "ordinario",
    estado: "borrador",
    ..._SIN_FACTURA,
    ...extra,
  };
}

const _GASTOS = [
  gasto(20, {
    concepto: "Reparación del portón",
    importe: "185000.00",
    tipo: "extraordinario",
    proveedor_id: idDe(11),
    cuit_emisor: "30000000015",
    punto_de_venta: "0003",
    tipo_de_comprobante: "B",
    numero_de_comprobante: "00001245",
    documento_receptor: "30000000023",
  }),
  gasto(21, { concepto: "Abono del ascensor", importe: "96500.00", estado: "sin_ia" }),
  gasto(22, { concepto: "Sueldo del encargado", importe: "910000.00", estado: "aprobado" }),
  gasto(23, {
    concepto: "Cambio de luminarias",
    importe: "74300.00",
    estado: "aprobado",
    periodo: "2026-11-01",
    proveedor_id: idDe(10),
    cuit_emisor: "30000000047",
    punto_de_venta: "0002",
    tipo_de_comprobante: "B",
    numero_de_comprobante: "00000071",
  }),
];

const _NOTAS = [
  {
    id: idDe(30),
    complejo_id: GASTOS,
    gasto_id: idDe(23),
    importe: "4300.00",
    periodo: "2026-12-01",
    periodo_de_la_factura: "2026-11-01",
    cuit_emisor: "30000000047",
    punto_de_venta: "0002",
    tipo_de_comprobante: "NCB",
    numero_de_comprobante: "00000011",
  },
];

const _CARGOS = [
  ["Uso del SUM", "15000.00", "reserva del 12/12", "borrador"],
  ["Consumo de agua", "8420.50", "importado desde planilla", "borrador"],
  ["Multa por ruidos", "20000.00", "acta del 02/12", "aprobado"],
].map(([concepto, importe, motivo, estado], posicion) => ({
  id: idDe(40 + posicion),
  complejo_id: GASTOS,
  unidad_id: _UNIDADES[posicion]?.id,
  concepto,
  importe,
  periodo: "2026-12-01",
  motivo,
  estado,
}));

function delPeriodo(periodo: string, ruta: string): unknown {
  const conDatos = periodo === `${PERIODO_DE_GASTOS}-01`;
  if (ruta === "gastos-aprobados") {
    // Un centavo más que la suma del grupo, a propósito: la pantalla muestra el total de la API.
    return conDatos
      ? {
          periodo,
          total: "980000.01",
          grupos: { [String(_GRUPOS[0]?.id)]: { total: "980000.00" } },
        }
      : { periodo, total: "0.00", grupos: {} };
  }
  if (ruta === "cargos-aprobados") {
    return { periodo, total: conDatos ? "20000.00" : "0.00", unidades: {} };
  }
  return { periodo, faltantes: [{ id: _CATEGORIAS[1]?.id, nombre: "Seguros" }] };
}

function json(respuesta: ServerResponse, estado: number, cuerpo: unknown): void {
  respuesta.writeHead(estado, { "content-type": "application/json" }).end(JSON.stringify(cuerpo));
}

const invalido = (campo: string, extra: Record<string, unknown> = {}) => ({
  detail: [{ type: "value_error", loc: ["body", campo], msg: "x", ...extra }],
});

/** Lo que contesta la API real a cada escritura, según el dato que la frena. */
function escribir(ruta: string, cuerpo: Record<string, unknown>): [number, unknown] {
  if (ruta.endsWith("/aprobar")) return [200, { id: idDe(20) }];
  if (ruta.endsWith("/gastos") && cuerpo.numero_de_comprobante === "00001245") {
    return [409, { detail: "conflicto", campo: "factura" }];
  }
  if (ruta.endsWith("/proveedores")) {
    if (!/^[0-9]{11}$/.test(String(cuerpo.cuit))) return [422, invalido("cuit")];
    if (_PROVEEDORES.some((p) => p.cuit === cuerpo.cuit)) {
      return [409, { detail: "conflicto", campo: "cuit" }];
    }
  }
  if (ruta === "/api/notas-de-credito" && cuerpo.importe === "80000.00") {
    return [
      422,
      invalido("importe", { type: "supera_lo_que_queda", identificadores: ["70000.00"] }),
    ];
  }
  return [201, { id: idDe(99) }];
}

type Escritura = { metodo: string; url: string; contentType: string; cuerpo: string };

/** `true` si contestó. Va antes del reparto por edificio: algunas rutas no llevan el del edificio. */
export function responderGastos(
  pedido: IncomingMessage,
  respuesta: ServerResponse,
  ruta: string,
  guardar: (escritura: Escritura) => void,
): boolean {
  const metodo = pedido.method ?? "GET";
  const base = `/api/complejos/${GASTOS}/`;
  if (metodo === "GET") {
    if (!ruta.startsWith(base)) return false;
    const resto = ruta.slice(base.length);
    const mensual =
      /^periodos\/([0-9-]+)\/(gastos-aprobados|cargos-aprobados|obligatorios-faltantes)$/.exec(
        resto,
      );
    const listas: Record<string, unknown> = {
      gastos: _GASTOS,
      proveedores: _PROVEEDORES,
      "notas-de-credito": _NOTAS,
      "cargos-particulares": _CARGOS,
      resumen: { ...fixture("resumen"), cuit: CUIT_DEL_EDIFICIO },
    };
    const datos = mensual ? delPeriodo(mensual[1] ?? "", mensual[2] ?? "") : listas[resto];
    if (datos === undefined) return false;
    json(respuesta, 200, datos);
    return true;
  }
  const esPropia =
    /^\/api\/(gastos|cargos-particulares|proveedores)\/[^/]+(\/aprobar)?$/.test(ruta) ||
    ruta === "/api/notas-de-credito" ||
    [`${base}gastos`, `${base}proveedores`, `${base}cargos-particulares`].includes(ruta);
  const esImportacion = ruta === `${base}cargos-particulares/importar`;
  if (!esPropia && !esImportacion) return false;

  const trozos: Buffer[] = [];
  pedido.on("data", (trozo: Buffer) => trozos.push(trozo));
  pedido.on("end", () => {
    const crudo = esImportacion ? "" : Buffer.concat(trozos).toString("utf8");
    guardar({
      metodo,
      url: pedido.url ?? "",
      contentType: String(pedido.headers["content-type"] ?? ""),
      cuerpo: crudo,
    });
    if (esImportacion) {
      json(respuesta, 422, {
        detail: [
          { fila: 4, motivo: "la unidad '9Z' no existe en este edificio" },
          { fila: 7, motivo: "dato inválido: importe" },
        ],
      });
      return;
    }
    const [estado, cuerpo] = escribir(ruta, crudo === "" ? {} : JSON.parse(crudo));
    json(respuesta, estado, cuerpo);
  });
  return true;
}
