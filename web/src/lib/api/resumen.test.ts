import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resumenDelEdificio, resumenesDeMisEdificios } from "./resumen";

const EDIFICIO = "11111111-1111-1111-1111-111111111111";

function mockFetch(respuesta: { status: number; cuerpo?: unknown }) {
  return vi.fn().mockResolvedValue({
    status: respuesta.status,
    json: async () => respuesta.cuerpo,
  } as unknown as Response);
}

describe("resumenDelEdificio", () => {
  beforeEach(() => {
    process.env.PROPTECH_URL_API_INTERNA = "http://api-interna:8000";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.PROPTECH_URL_API_INTERNA;
  });

  it("pide GET /api/complejos/{id}/resumen", async () => {
    const fetchFalso = mockFetch({
      status: 200,
      cuerpo: { informe: { suma: "1.000000", diferencia: "0.000000", estado: "ok" } },
    });
    vi.stubGlobal("fetch", fetchFalso);
    await resumenDelEdificio(EDIFICIO);
    expect(fetchFalso.mock.calls[0]?.[0]).toBe(
      `http://api-interna:8000/api/complejos/${EDIFICIO}/resumen`,
    );
  });

  it("si informe.suma no es texto decimal, da fallo (D2: la web no calcula sobre un dato roto)", async () => {
    vi.stubGlobal(
      "fetch",
      mockFetch({
        status: 200,
        cuerpo: { informe: { suma: "no-es-decimal", diferencia: "0.000000", estado: "ok" } },
      }),
    );
    expect(await resumenDelEdificio(EDIFICIO)).toEqual({ estado: "fallo" });
  });

  it("R3C-2 · con un id que no es UUID (podría venir de params.id de la URL) da no_existe, sin llamar a fetch", async () => {
    const fetchFalso = vi.fn();
    vi.stubGlobal("fetch", fetchFalso);
    expect(await resumenDelEdificio("..%2F..%2Fsalud")).toEqual({ estado: "no_existe" });
    expect(fetchFalso).not.toHaveBeenCalled();
  });
});

describe("resumenesDeMisEdificios (D-169)", () => {
  const OTRO = "22222222-2222-2222-2222-222222222222";
  const informe = { suma: "1.000000", diferencia: "0.000000", estado: "ok" };

  beforeEach(() => {
    process.env.PROPTECH_URL_API_INTERNA = "http://api-interna:8000";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete process.env.PROPTECH_URL_API_INTERNA;
  });

  it("trae todos con un solo pedido", async () => {
    const fetchFalso = mockFetch({
      status: 200,
      cuerpo: [
        { id: EDIFICIO, informe },
        { id: OTRO, informe },
      ],
    });
    vi.stubGlobal("fetch", fetchFalso);
    expect([...(await resumenesDeMisEdificios()).keys()]).toEqual([EDIFICIO, OTRO]);
    expect(fetchFalso).toHaveBeenCalledTimes(1);
    expect(fetchFalso.mock.calls[0]?.[0]).toBe("http://api-interna:8000/api/complejos/resumenes");
  });

  it("uno con la suma rota no arrastra a los demás", async () => {
    vi.stubGlobal(
      "fetch",
      mockFetch({
        status: 200,
        cuerpo: [
          { id: EDIFICIO, informe: { ...informe, suma: "no-es-decimal" } },
          { id: OTRO, informe },
        ],
      }),
    );
    expect([...(await resumenesDeMisEdificios()).keys()]).toEqual([OTRO]);
  });

  it("si la API falla, la lista se muestra igual, sin resúmenes", async () => {
    vi.stubGlobal("fetch", mockFetch({ status: 500 }));
    expect((await resumenesDeMisEdificios()).size).toBe(0);
  });
});
