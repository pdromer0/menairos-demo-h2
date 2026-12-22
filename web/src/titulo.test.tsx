import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { fetchPendiente, json, libro } from "./fetch-falso";
import { Lecturas } from "./lecturas";

// The page's <title> (hito-1.md §Estados del título) with the real page and a `fetch` that answers
// when the test says so. The years are fixed in the answers; the titles are written out.

const SIN_ANIO = "Mis lecturas";
const DE_2025 = "Mis lecturas · 2025";
const DE_2026 = "Mis lecturas · 2026";

const DUNE = libro(1, "Dune", "Frank Herbert");
const LISTAS = { pendientes: [DUNE], leidos: [] };

type Servidor = ReturnType<typeof fetchPendiente>;

beforeEach(() => {
  // As if the page had not been served with a title: the page itself has to set it.
  document.title = "";
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function abrir(): Promise<Servidor> {
  const servidor = fetchPendiente();
  render(<Lecturas />);
  await esperar(servidor, 1);
  return servidor;
}

/** Waits until the page has asked for both `GET`s `ronda` times. */
async function esperar(servidor: Servidor, ronda: number) {
  await waitFor(() => {
    expect(servidor.de("GET", "/api/libros")).toHaveLength(ronda);
    expect(servidor.de("GET", "/api/resumen")).toHaveLength(ronda);
  });
}

async function resumen(servidor: Servidor, ronda: number, respuesta: Response | Error) {
  await act(async () => {
    servidor.nesima("GET", "/api/resumen", ronda).responder(respuesta);
  });
}

async function libros(servidor: Servidor, ronda: number, respuesta: Response | Error) {
  await act(async () => {
    servidor.nesima("GET", "/api/libros", ronda).responder(respuesta);
  });
}

/** Both `GET`s of the `ronda`-th request answer well, the summary with this year. */
async function responder(servidor: Servidor, ronda: number, anio: number) {
  await libros(servidor, ronda, json(LISTAS));
  await resumen(servidor, ronda, json({ anio, total: 1 }));
}

/** Gets the page to «Con datos» with the title of `anio`. */
async function conAnio(anio: number): Promise<Servidor> {
  const servidor = await abrir();
  await responder(servidor, 1, anio);
  await screen.findByRole("button", { name: "Marcar como leído" });
  return servidor;
}

/** The reader marks the book: once saved, the page asks for the data again (request 2). */
async function pedirOtraVez(servidor: Servidor) {
  fireEvent.click(screen.getByRole("button", { name: "Marcar como leído" }));
  await waitFor(() => expect(servidor.de("POST", "/api/libros/1/leido")).toHaveLength(1));
  await act(async () => {
    servidor.nesima("POST", "/api/libros/1/leido", 1).responder(json({ ...DUNE }));
  });
  await esperar(servidor, 2);
}

/** The reader adds a book and its `POST` (the `n`-th) answers 201: the page asks for the data again. */
async function anadir(servidor: Servidor, n: number) {
  fireEvent.change(screen.getByLabelText("Título"), { target: { value: `Libro ${n}` } });
  fireEvent.change(screen.getByLabelText("Autor"), { target: { value: "Autora" } });
  fireEvent.click(screen.getByRole("button", { name: "Añadir" }));
  await waitFor(() => expect(servidor.de("POST", "/api/libros")).toHaveLength(n));
  await act(async () => {
    servidor
      .nesima("POST", "/api/libros", n)
      .responder(json(libro(10 + n, `Libro ${n}`, "Autora"), 201));
  });
}

describe("Sin año", () => {
  test("antes de que llegue ninguna respuesta, el título es «Mis lecturas»", async () => {
    await abrir();
    expect(document.title).toBe(SIN_ANIO);
  });

  test("llega la respuesta: el título pasa a «Mis lecturas · AAAA» con su anio", async () => {
    const servidor = await abrir();
    await responder(servidor, 1, 2025);
    await waitFor(() => expect(document.title).toBe(DE_2025));
  });

  test("el título sigue al resumen, no a las listas: llega el resumen y las listas tardan", async () => {
    const servidor = await abrir();
    await resumen(servidor, 1, json({ anio: 2025, total: 0 }));
    await waitFor(() => expect(document.title).toBe(DE_2025));
    expect(screen.getByText("Cargando…")).toBeTruthy();
  });

  test.each([
    ["un 500", () => json({ error: "x" }, 500)],
    ["un 404", () => json({ error: "x" }, 404)],
    ["la red caída", () => new Error("sin red")],
    ["un cuerpo que no es el del contrato", () => json({ anio: "2025", total: 0 })],
    ["un anio que no es un entero", () => json({ anio: 2025.5, total: 0 })],
  ])("falla la petición con %s: sigue «Mis lecturas»", async (_caso, respuesta) => {
    const servidor = await abrir();
    await resumen(servidor, 1, respuesta());
    await libros(servidor, 1, json(LISTAS));
    await screen.findByRole("alert");
    expect(document.title).toBe(SIN_ANIO);
  });

  test("falla la lista y no el resumen: la página queda en Con error y llega el año del resumen", async () => {
    const servidor = await abrir();
    await libros(servidor, 1, json({ error: "x" }, 500));
    await resumen(servidor, 1, json({ anio: 2025, total: 0 }));
    await screen.findByText("No se pudieron cargar tus libros");
    expect(document.title).toBe(DE_2025);
  });

  test("se pide el resumen otra vez sin respuesta: sigue «Mis lecturas»", async () => {
    const servidor = await abrir();
    await resumen(servidor, 1, json({ error: "x" }, 500));
    await libros(servidor, 1, json(LISTAS));
    fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    await esperar(servidor, 2);
    expect(document.title).toBe(SIN_ANIO);
    await responder(servidor, 2, 2026);
    await waitFor(() => expect(document.title).toBe(DE_2026));
  });
});

describe("Con año", () => {
  test("se pide el resumen otra vez y tarda: conserva el título con el año", async () => {
    const servidor = await conAnio(2025);
    expect(document.title).toBe(DE_2025);
    await pedirOtraVez(servidor);
    expect(document.title).toBe(DE_2025);
  });

  test("llega la respuesta: pone el anio de esa respuesta", async () => {
    const servidor = await conAnio(2025);
    await pedirOtraVez(servidor);
    await responder(servidor, 2, 2026);
    await waitFor(() => expect(document.title).toBe(DE_2026));
  });

  test("falla la petición: conserva el último año recibido", async () => {
    const servidor = await conAnio(2025);
    await pedirOtraVez(servidor);
    await resumen(servidor, 2, json({ error: "x" }, 500));
    await libros(servidor, 2, json(LISTAS));
    await screen.findByText("No se pudieron cargar tus libros");
    expect(document.title).toBe(DE_2025);
  });

  test("falla la petición con la red caída, y la página sin datos: conserva el año", async () => {
    const servidor = await conAnio(2025);
    await pedirOtraVez(servidor);
    await resumen(servidor, 2, new Error("sin red"));
    await libros(servidor, 2, new Error("sin red"));
    await screen.findByRole("button", { name: "Reintentar" });
    expect(screen.queryByText(/leído/)).toBeNull();
    expect(document.title).toBe(DE_2025);
  });
});

describe("la petición del resumen y su cancelación", () => {
  function cancelada(servidor: Servidor, ronda: number): boolean | undefined {
    return servidor.nesima("GET", "/api/resumen", ronda).senal?.aborted;
  }

  test("si la lista falla antes, la petición del resumen sigue y su año llega al título", async () => {
    const servidor = await abrir();
    await libros(servidor, 1, json({ error: "x" }, 500));
    await screen.findByText("No se pudieron cargar tus libros");
    expect(cancelada(servidor, 1)).toBe(false);
    await resumen(servidor, 1, json({ anio: 2025, total: 0 }));
    expect(document.title).toBe(DE_2025);
  });

  test("al reintentar, la petición anterior del resumen se cancela", async () => {
    const servidor = await abrir();
    await libros(servidor, 1, json({ error: "x" }, 500));
    fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    await esperar(servidor, 2);
    expect(cancelada(servidor, 1)).toBe(true);
    expect(cancelada(servidor, 2)).toBe(false);
  });

  test("si otra petición releva a la primera, la del resumen de la primera se cancela", async () => {
    const servidor = await abrir();
    await anadir(servidor, 1);
    await esperar(servidor, 2);
    expect(cancelada(servidor, 1)).toBe(true);
    expect(cancelada(servidor, 2)).toBe(false);
  });

  test("al cerrar la página, la petición del resumen se cancela", async () => {
    const servidor = await abrir();
    cleanup();
    expect(cancelada(servidor, 1)).toBe(true);
  });
});

// In a browser a request that another one took over is cancelled, which is the same as ignoring its
// answer. The fake `fetch` answers anyway, as a response that had already arrived would: the title
// has to ignore it by the request's number.
describe("Con año × Llega la respuesta, con dos peticiones solapadas", () => {
  test("la primera responde después: el título muestra el año de la segunda", async () => {
    const servidor = await abrir();
    await anadir(servidor, 1); // Cargando × Se añade un libro: the first request is still pending.
    await esperar(servidor, 2);
    await responder(servidor, 2, 2026);
    await waitFor(() => expect(document.title).toBe(DE_2026));
    await responder(servidor, 1, 2025);
    expect(document.title).toBe(DE_2026);
  });

  test("la primera responde antes: no se aplica, y el título es el de la segunda", async () => {
    const servidor = await abrir();
    await anadir(servidor, 1);
    await esperar(servidor, 2);
    await resumen(servidor, 1, json({ anio: 2025, total: 0 }));
    expect(document.title).toBe(SIN_ANIO);
    await responder(servidor, 2, 2026);
    await waitFor(() => expect(document.title).toBe(DE_2026));
  });

  test("con un año ya puesto, la segunda responde antes que la primera: sigue el de la segunda", async () => {
    const servidor = await conAnio(2024);
    await anadir(servidor, 1); // Con datos × Se añade un libro: request 2.
    await esperar(servidor, 2);
    await anadir(servidor, 2); // Cargando × Se añade un libro: request 3, with 2 still pending.
    await esperar(servidor, 3);
    await responder(servidor, 3, 2026);
    await waitFor(() => expect(document.title).toBe(DE_2026));
    await responder(servidor, 2, 2025);
    expect(document.title).toBe(DE_2026);
  });
});
