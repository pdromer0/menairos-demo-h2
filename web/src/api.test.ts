import { afterEach, describe, expect, test, vi } from "vitest";
import { cambiarLectura, crearLibro, pedirDatos } from "./api";
import { json, libro } from "./fetch-falso";

afterEach(() => {
  vi.unstubAllGlobals();
});

const LIBROS = {
  pendientes: [libro(1, "Dune", "Frank Herbert")],
  leidos: [libro(2, "Emma", "Jane Austen", "2026-03-05")],
};
const RESUMEN = { anio: 2026, total: 1 };

/** A `fetch` that answers each route with `respuestas[ruta]` and records every call. */
function servidor(respuestas: Record<string, () => Response | Promise<Response>>) {
  const fetchFalso = vi.fn(async (ruta: string) => {
    const responder = respuestas[ruta];
    if (!responder) {
      throw new Error(`ruta inesperada: ${ruta}`);
    }
    return responder();
  });
  vi.stubGlobal("fetch", fetchFalso);
  return fetchFalso;
}

test("pide las dos rutas GET y junta sus datos", async () => {
  const fetchFalso = servidor({
    "/api/libros": () => json(LIBROS),
    "/api/resumen": () => json(RESUMEN),
  });
  const datos = await pedirDatos(new AbortController().signal);
  expect(datos).toEqual({ ...LIBROS, resumen: RESUMEN });
  expect(fetchFalso.mock.calls.map((llamada) => llamada[0]).sort()).toEqual([
    "/api/libros",
    "/api/resumen",
  ]);
});

test.each([
  ["los libros dan 500", { "/api/libros": () => json({ error: "x" }, 500) }],
  ["el resumen da 500", { "/api/resumen": () => json({ error: "x" }, 500) }],
  [
    "falla la red en los libros",
    {
      "/api/libros": () => {
        throw new TypeError("Failed to fetch");
      },
    },
  ],
  ["los libros no son JSON", { "/api/libros": () => new Response("<html>", { status: 200 }) }],
])("falla la carga si %s", async (_nombre, cambios) => {
  servidor({
    "/api/libros": () => json(LIBROS),
    "/api/resumen": () => json(RESUMEN),
    ...cambios,
  });
  await expect(pedirDatos(new AbortController().signal)).rejects.toBeInstanceOf(Error);
});

test.each([
  ["faltan los pendientes", { leidos: LIBROS.leidos }],
  ["un pendiente trae fecha", { ...LIBROS, pendientes: [libro(1, "Dune", "F", "2026-01-01")] }],
  ["un leído no trae fecha", { ...LIBROS, leidos: [libro(2, "Emma", "Jane Austen")] }],
  ["un leído trae una fecha rara", { ...LIBROS, leidos: [libro(2, "Emma", "J", "05/03/2026")] }],
  ["un id no es entero", { ...LIBROS, pendientes: [{ ...libro(1, "Dune", "F"), id: "1" }] }],
  ["un título no es texto", { ...LIBROS, pendientes: [{ ...libro(1, "Dune", "F"), titulo: 7 }] }],
  ["la lista no es una lista", { ...LIBROS, leidos: {} }],
])("falla la carga si %s", async (_nombre, cuerpo) => {
  servidor({ "/api/libros": () => json(cuerpo), "/api/resumen": () => json(RESUMEN) });
  await expect(pedirDatos(new AbortController().signal)).rejects.toThrow();
});

test.each([
  ["falta el total", { anio: 2026 }],
  ["el total no es entero", { anio: 2026, total: "1" }],
  ["el total es negativo", { anio: 2026, total: -1 }],
  ["el resumen no es un objeto", [1]],
])("falla la carga si en el resumen %s", async (_nombre, resumen) => {
  servidor({ "/api/libros": () => json(LIBROS), "/api/resumen": () => json(resumen) });
  await expect(pedirDatos(new AbortController().signal)).rejects.toThrow();
});

test("«leido» envía POST y «pendiente» envía DELETE a la ruta del libro", async () => {
  const fetchFalso = vi.fn(async (_ruta: string, _opciones?: RequestInit) => json({}));
  vi.stubGlobal("fetch", fetchFalso);
  expect(await cambiarLectura(7, "leido")).toBe("guardado");
  expect(await cambiarLectura(7, "pendiente")).toBe("guardado");
  expect(fetchFalso.mock.calls.map(([ruta, opciones]) => [ruta, opciones?.method])).toEqual([
    ["/api/libros/7/leido", "POST"],
    ["/api/libros/7/leido", "DELETE"],
  ]);
});

test.each([
  [404, "no-existe"],
  [500, "fallo"],
  [422, "fallo"],
  [503, "fallo"],
])("un %i al cambiar es «%s»", async (estado, esperado) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => json({ error: "x" }, estado)),
  );
  expect(await cambiarLectura(7, "leido")).toBe(esperado);
});

test("un fallo de red al cambiar no rechaza: es «fallo»", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => {
      throw new TypeError("Failed to fetch");
    }),
  );
  expect(await cambiarLectura(7, "pendiente")).toBe("fallo");
});

describe("crearLibro", () => {
  test("envía POST /api/libros con el título y el autor tal como se escribieron", async () => {
    const fetchFalso = vi.fn(async (_ruta: string, _opciones?: RequestInit) => json({}, 201));
    vi.stubGlobal("fetch", fetchFalso);
    expect(await crearLibro("  Dune ", "Frank Herbert")).toEqual({ tipo: "creado" });
    const [ruta, opciones] = fetchFalso.mock.calls[0] ?? [];
    expect(ruta).toBe("/api/libros");
    expect(opciones?.method).toBe("POST");
    expect(new Headers(opciones?.headers).get("Content-Type")).toBe("application/json");
    expect(JSON.parse(String(opciones?.body))).toEqual({
      titulo: "  Dune ",
      autor: "Frank Herbert",
    });
  });

  test("un 422 con su mensaje es «rechazado», con el texto de la API", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => json({ error: "El título no puede estar vacío" }, 422)),
    );
    expect(await crearLibro("x", "y")).toEqual({
      tipo: "rechazado",
      mensaje: "El título no puede estar vacío",
    });
  });

  test.each([
    ["un 422 sin cuerpo JSON", () => new Response("<html>", { status: 422 })],
    ["un 422 sin `error`", () => json({ detalle: "x" }, 422)],
    ["un 422 con `error` que no es texto", () => json({ error: 7 }, 422)],
    ["un 422 con `error` vacío", () => json({ error: "  " }, 422)],
    ["un 500", () => json({ error: "x" }, 500)],
    ["un 200", () => json({}, 200)],
    ["un 404", () => json({ error: "x" }, 404)],
  ])("%s es «fallo»", async (_nombre, responder) => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => responder()),
    );
    expect(await crearLibro("x", "y")).toEqual({ tipo: "fallo" });
  });

  test("un fallo de red no rechaza: es «fallo»", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }),
    );
    expect(await crearLibro("x", "y")).toEqual({ tipo: "fallo" });
  });
});
