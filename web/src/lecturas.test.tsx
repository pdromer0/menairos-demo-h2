import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import type { Libro } from "./api";
import { fetchPendiente, json, libro } from "./fetch-falso";
import { Lecturas } from "./lecturas";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

type Servidor = ReturnType<typeof fetchPendiente>;
interface Listas {
  pendientes: Libro[];
  leidos: Libro[];
}

const DUNE = libro(1, "Dune", "Frank Herbert");
const EMMA = libro(2, "Emma", "Jane Austen", "2026-03-05");
const LISTAS: Listas = { pendientes: [DUNE], leidos: [EMMA] };
const VACIAS: Listas = { pendientes: [], leidos: [] };

/** Answers the `ronda`-th pair of `GET`s (from 1) with these lists and this count. */
async function responderCarga(servidor: Servidor, ronda: number, listas: Listas, total: number) {
  await waitFor(() => {
    expect(servidor.de("GET", "/api/libros")).toHaveLength(ronda);
    expect(servidor.de("GET", "/api/resumen")).toHaveLength(ronda);
  });
  await act(async () => {
    servidor.nesima("GET", "/api/libros", ronda).responder(json(listas));
    servidor.nesima("GET", "/api/resumen", ronda).responder(json({ anio: 2026, total }));
  });
}

async function fallarCarga(servidor: Servidor, ronda: number) {
  await waitFor(() => expect(servidor.de("GET", "/api/libros")).toHaveLength(ronda));
  await act(async () => {
    servidor.nesima("GET", "/api/libros", ronda).responder(json({ error: "x" }, 500));
    servidor.nesima("GET", "/api/resumen", ronda).responder(json({ anio: 2026, total: 0 }));
  });
}

/** Answers the change in flight (`POST` or `DELETE` of that book). */
async function responderCambio(
  servidor: Servidor,
  metodo: string,
  id: number,
  r: Response | Error,
) {
  await waitFor(() => expect(servidor.de(metodo, `/api/libros/${id}/leido`)).toHaveLength(1));
  await act(async () => {
    servidor.nesima(metodo, `/api/libros/${id}/leido`, 1).responder(r);
  });
}

/** Opens the page and gets it to «Con datos». */
async function conDatos(listas: Listas = LISTAS, total = 1) {
  const servidor = fetchPendiente();
  render(<Lecturas />);
  await responderCarga(servidor, 1, listas, total);
  await screen.findByRole("heading", { name: "Pendientes" });
  return servidor;
}

function botones(nombre: string) {
  return screen.queryAllByRole("button", { name: nombre }) as HTMLButtonElement[];
}

/** The buttons of the lists and of «Reintentar»: every button but the form's «Añadir» (alta.test.tsx). */
function botonesDeListas() {
  return screen
    .queryAllByRole("button")
    .filter((boton) => boton.textContent !== "Añadir") as HTMLButtonElement[];
}

/** The lists' buttons are off with `aria-disabled`, not `disabled`, so they keep the focus. */
function apagado(boton: HTMLElement): boolean {
  return boton.getAttribute("aria-disabled") === "true";
}

function antes(a: Element, b: Element): boolean {
  return Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
}

describe("Cargando", () => {
  test("la primera vez solo enseña el encabezado y «Cargando…»", () => {
    fetchPendiente();
    render(<Lecturas />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Mis lecturas");
    expect(screen.getByText("Cargando…")).toBeTruthy();
    expect(screen.queryByText(/Este año llevas/)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Pendientes" })).toBeNull();
    expect(botonesDeListas()).toHaveLength(0);
  });

  test("pide las dos rutas GET, una vez cada una", () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    expect(servidor.llamadas.map((l) => `${l.metodo} ${l.ruta}`).sort()).toEqual([
      "GET /api/libros",
      "GET /api/resumen",
    ]);
  });

  test("si espera solo una de las dos respuestas, sigue en «Cargando…»", async () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    await act(async () => {
      servidor.nesima("GET", "/api/libros", 1).responder(json(LISTAS));
    });
    expect(screen.getByText("Cargando…")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Pendientes" })).toBeNull();
  });

  test("al cerrar la página se cancelan las peticiones", () => {
    const servidor = fetchPendiente();
    const { unmount } = render(<Lecturas />);
    unmount();
    expect(servidor.llamadas.map((l) => l.senal?.aborted)).toEqual([true, true]);
  });
});

describe("Con datos", () => {
  test("enseña el recuento, los pendientes y los leídos con sus botones", async () => {
    await conDatos();
    expect(screen.getByText("Este año llevas 1 libro leído")).toBeTruthy();
    const pendientes = within(screen.getByRole("region", { name: "Pendientes" }));
    expect(pendientes.getByText("Dune")).toBeTruthy();
    expect(pendientes.getByText("Frank Herbert")).toBeTruthy();
    expect(pendientes.getByRole("button", { name: "Marcar como leído" })).toBeTruthy();
    const leidos = within(screen.getByRole("region", { name: "Leídos" }));
    expect(leidos.getByText("Emma")).toBeTruthy();
    expect(leidos.getByText("Jane Austen")).toBeTruthy();
    expect(leidos.getByText("05/03/2026")).toBeTruthy();
    expect(leidos.getByRole("button", { name: "Devolver a pendiente" })).toBeTruthy();
  });

  test("el orden de arriba abajo es: encabezado, recuento, pendientes, leídos", async () => {
    await conDatos();
    const orden = [
      screen.getByRole("heading", { level: 1 }),
      screen.getByText(/Este año llevas/),
      screen.getByRole("heading", { name: "Pendientes" }),
      screen.getByRole("heading", { name: "Leídos" }),
    ];
    for (const [i, elemento] of orden.entries()) {
      const siguiente = orden[i + 1];
      if (siguiente) {
        expect(antes(elemento, siguiente)).toBe(true);
      }
    }
  });

  test("cada lista sale en el orden en que la da la API, sin reordenarla", async () => {
    const listas = {
      pendientes: [libro(5, "Zeta", "A"), libro(3, "Alfa", "B"), libro(4, "Mu", "C")],
      leidos: [
        libro(8, "Ocho", "A", "2026-01-02"),
        libro(9, "Nueve", "B", "2026-06-30"),
        libro(7, "Siete", "C", "2025-12-31"),
      ],
    };
    await conDatos(listas, 2);
    const titulos = (nombre: string) =>
      within(screen.getByRole("region", { name: nombre }))
        .getAllByRole("listitem")
        .map((fila) => fila.querySelector(".titulo")?.textContent);
    expect(titulos("Pendientes")).toEqual(["Zeta", "Alfa", "Mu"]);
    expect(titulos("Leídos")).toEqual(["Ocho", "Nueve", "Siete"]);
  });

  test("la fecha se escribe como DD/MM/AAAA en cada leído", async () => {
    const listas = {
      pendientes: [],
      leidos: [libro(1, "A", "X", "2026-12-31"), libro(2, "B", "Y", "2026-01-09")],
    };
    await conDatos(listas, 2);
    expect(screen.getByText("31/12/2026")).toBeTruthy();
    expect(screen.getByText("09/01/2026")).toBeTruthy();
    expect(screen.queryByText("2026-12-31")).toBeNull();
  });

  test.each([
    [0, "Este año llevas 0 libros leídos"],
    [1, "Este año llevas 1 libro leído"],
    [7, "Este año llevas 7 libros leídos"],
  ])("con total %i dice «%s»", async (total, texto) => {
    await conDatos(LISTAS, total);
    expect(screen.getByText(texto)).toBeTruthy();
  });

  test("una lista sin libros dice «Ninguno todavía»", async () => {
    await conDatos({ pendientes: [], leidos: [EMMA] });
    const pendientes = within(screen.getByRole("region", { name: "Pendientes" }));
    expect(pendientes.getByText("Ninguno todavía")).toBeTruthy();
    expect(screen.queryByText("Aún no hay libros. Añade el primero")).toBeNull();
    await cleanup();
    await conDatos({ pendientes: [DUNE], leidos: [] }, 0);
    const leidos = within(screen.getByRole("region", { name: "Leídos" }));
    expect(leidos.getByText("Ninguno todavía")).toBeTruthy();
  });

  test("el título y el autor se pintan como texto, no como HTML", async () => {
    const listas = {
      pendientes: [libro(1, "<b>hola</b>", "<i>yo</i>")],
      leidos: [libro(2, '<img src="x" onerror="alert(1)">', "<u>tú</u>", "2026-03-05")],
    };
    await conDatos(listas);
    expect(screen.getByText("<b>hola</b>")).toBeTruthy();
    expect(screen.getByText("<i>yo</i>")).toBeTruthy();
    expect(screen.getByText('<img src="x" onerror="alert(1)">')).toBeTruthy();
    expect(document.querySelector("b, i, u, img")).toBeNull();
  });

  test("todo lo que se pulsa es un botón de verdad, sin tabindex", async () => {
    await conDatos();
    for (const boton of botonesDeListas() as HTMLButtonElement[]) {
      expect(boton.tagName).toBe("BUTTON");
      expect(boton.hasAttribute("tabindex")).toBe(false);
      expect(apagado(boton)).toBe(false);
    }
  });
});

describe("Vacía", () => {
  test("enseña el recuento y «Aún no hay libros. Añade el primero», sin listas", async () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    await responderCarga(servidor, 1, VACIAS, 0);
    expect(await screen.findByText("Aún no hay libros. Añade el primero")).toBeTruthy();
    expect(screen.getByText("Este año llevas 0 libros leídos")).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Pendientes" })).toBeNull();
    expect(screen.queryByRole("heading", { name: "Leídos" })).toBeNull();
    expect(botonesDeListas()).toHaveLength(0);
  });
});

describe("Con error", () => {
  test.each([
    ["fallan los dos GET", true, true],
    ["falla solo el de los libros", true, false],
    ["falla solo el del resumen", false, true],
  ])("si %s, dice que no se pudieron cargar y ofrece «Reintentar»", async (_n, libros, resumen) => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    await waitFor(() => expect(servidor.de("GET", "/api/resumen")).toHaveLength(1));
    await act(async () => {
      servidor
        .nesima("GET", "/api/libros", 1)
        .responder(libros ? json({ error: "x" }, 500) : json(LISTAS));
      servidor
        .nesima("GET", "/api/resumen", 1)
        .responder(resumen ? new TypeError("Failed to fetch") : json({ anio: 2026, total: 1 }));
    });
    expect(await screen.findByText("No se pudieron cargar tus libros")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeTruthy();
    expect(screen.queryByText(/Este año llevas/)).toBeNull();
    expect(screen.queryByRole("heading", { name: "Pendientes" })).toBeNull();
  });

  test("«Reintentar» vuelve a pedir los dos GET y, si llegan, enseña la página", async () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    await fallarCarga(servidor, 1);
    fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Cargando…")).toBeTruthy();
    expect(screen.queryByText("No se pudieron cargar tus libros")).toBeNull();
    await responderCarga(servidor, 2, LISTAS, 1);
    expect(await screen.findByRole("heading", { name: "Pendientes" })).toBeTruthy();
    expect(screen.getByText("Este año llevas 1 libro leído")).toBeTruthy();
  });

  test("«Reintentar» puede fallar otra vez y vuelve a ofrecerse", async () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    await fallarCarga(servidor, 1);
    fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    await fallarCarga(servidor, 2);
    expect(await screen.findByRole("button", { name: "Reintentar" })).toBeTruthy();
  });

  test("una respuesta con una forma que no es la del contrato cuenta como fallo", async () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    await waitFor(() => expect(servidor.de("GET", "/api/resumen")).toHaveLength(1));
    await act(async () => {
      servidor.nesima("GET", "/api/libros", 1).responder(json({ pendientes: [], leidos: 3 }));
      servidor.nesima("GET", "/api/resumen", 1).responder(json({ anio: 2026, total: 0 }));
    });
    expect(await screen.findByText("No se pudieron cargar tus libros")).toBeTruthy();
  });
});

describe("Marcar como leído y Devolver a pendiente", () => {
  test("«Marcar como leído» envía POST al libro y desactiva todos los botones", async () => {
    const listas = { pendientes: [DUNE, libro(3, "Ubik", "Philip K. Dick")], leidos: [EMMA] };
    const servidor = await conDatos(listas, 1);
    fireEvent.click(botones("Marcar como leído")[0] as HTMLButtonElement);
    await waitFor(() => expect(servidor.de("POST", "/api/libros/1/leido")).toHaveLength(1));
    const todos = botonesDeListas() as HTMLButtonElement[];
    expect(todos).toHaveLength(3);
    expect(todos.every(apagado)).toBe(true);
    expect(todos.some((boton) => boton.disabled)).toBe(false);
    // The lists are still on screen, and nothing else has been asked yet.
    expect(screen.getByText("Dune")).toBeTruthy();
    expect(servidor.de("GET", "/api/libros")).toHaveLength(1);
  });

  test("«Devolver a pendiente» envía DELETE al libro", async () => {
    const servidor = await conDatos();
    fireEvent.click(screen.getByRole("button", { name: "Devolver a pendiente" }));
    await waitFor(() => expect(servidor.de("DELETE", "/api/libros/2/leido")).toHaveLength(1));
  });

  test("pulsar con los botones desactivados no envía nada más", async () => {
    const servidor = await conDatos();
    const marcar = botones("Marcar como leído")[0] as HTMLButtonElement;
    fireEvent.click(marcar);
    fireEvent.click(marcar);
    fireEvent.click(screen.getByRole("button", { name: "Devolver a pendiente" }));
    await waitFor(() => expect(servidor.de("POST", "/api/libros/1/leido")).toHaveLength(1));
    expect(servidor.de("DELETE", "/api/libros/2/leido")).toHaveLength(0);
  });

  test("tras el 200 vuelve a pedir los datos, con los botones desactivados y lo anterior a la vista", async () => {
    const servidor = await conDatos();
    fireEvent.click(botones("Marcar como leído")[0] as HTMLButtonElement);
    await responderCambio(servidor, "POST", 1, json({}));
    await waitFor(() => expect(servidor.de("GET", "/api/libros")).toHaveLength(2));
    expect(servidor.de("GET", "/api/resumen")).toHaveLength(2);
    expect(screen.getByText("Dune")).toBeTruthy();
    expect(screen.getByText("Este año llevas 1 libro leído")).toBeTruthy();
    expect(botonesDeListas().every(apagado)).toBe(true);
    expect(screen.queryByText("Cargando…")).toBeNull();
  });

  test("cuando llegan los datos, enseña las listas y el recuento nuevos sin recargar", async () => {
    const servidor = await conDatos();
    fireEvent.click(botones("Marcar como leído")[0] as HTMLButtonElement);
    await responderCambio(servidor, "POST", 1, json({}));
    const hoy = libro(1, "Dune", "Frank Herbert", "2026-12-22");
    await responderCarga(servidor, 2, { pendientes: [], leidos: [hoy, EMMA] }, 2);
    expect(await screen.findByText("Este año llevas 2 libros leídos")).toBeTruthy();
    expect(screen.getByText("22/12/2026")).toBeTruthy();
    expect(
      within(screen.getByRole("region", { name: "Pendientes" })).getByText("Ninguno todavía"),
    ).toBeTruthy();
    expect(botonesDeListas().some(apagado)).toBe(false);
  });

  test("aunque el recuento no cambie, las listas nuevas se enseñan (leído de otro año)", async () => {
    const viejo = libro(2, "Emma", "Jane Austen", "2025-03-05");
    const servidor = await conDatos({ pendientes: [DUNE], leidos: [viejo] }, 0);
    expect(screen.getByText("Este año llevas 0 libros leídos")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Devolver a pendiente" }));
    await responderCambio(servidor, "DELETE", 2, json({}));
    await responderCarga(
      servidor,
      2,
      { pendientes: [DUNE, libro(2, "Emma", "Jane Austen")], leidos: [] },
      0,
    );
    await waitFor(() => expect(botones("Marcar como leído")).toHaveLength(2));
    expect(screen.getByText("Este año llevas 0 libros leídos")).toBeTruthy();
    expect(
      within(screen.getByRole("region", { name: "Leídos" })).getByText("Ninguno todavía"),
    ).toBeTruthy();
  });

  test("si al volver a pedir ya no queda ningún libro, pasa a Vacía", async () => {
    const servidor = await conDatos({ pendientes: [DUNE], leidos: [] }, 0);
    fireEvent.click(screen.getByRole("button", { name: "Marcar como leído" }));
    await responderCambio(servidor, "POST", 1, json({}));
    await responderCarga(servidor, 2, VACIAS, 0);
    expect(await screen.findByText("Aún no hay libros. Añade el primero")).toBeTruthy();
  });
});

describe("el cambio no se guarda", () => {
  const NO_GUARDADO = "No se pudo guardar el cambio. Inténtalo de nuevo";
  const MENSAJES = [
    {
      caso: "404",
      respuesta: () => json({ error: "No existe ese libro" }, 404),
      mensaje: "Ese libro ya no existe",
    },
    { caso: "500", respuesta: () => json({ error: "x" }, 500), mensaje: NO_GUARDADO },
    { caso: "422", respuesta: () => json({ error: "x" }, 422), mensaje: NO_GUARDADO },
    {
      caso: "fallo de red",
      respuesta: () => new TypeError("Failed to fetch"),
      mensaje: NO_GUARDADO,
    },
  ];

  test.each(MENSAJES)(
    "con $caso dice «$mensaje» debajo del recuento y vuelve a pedir los datos",
    async ({ respuesta: crear, mensaje }) => {
      const respuesta = crear();
      const servidor = await conDatos();
      fireEvent.click(botones("Marcar como leído")[0] as HTMLButtonElement);
      await responderCambio(servidor, "POST", 1, respuesta);
      const aviso = await screen.findByText(mensaje);
      const recuento = screen.getByText(/Este año llevas/);
      expect(antes(recuento, aviso)).toBe(true);
      expect(antes(aviso, screen.getByRole("heading", { name: "Pendientes" }))).toBe(true);
      await waitFor(() => expect(servidor.de("GET", "/api/libros")).toHaveLength(2));
      expect(servidor.de("GET", "/api/resumen")).toHaveLength(2);
    },
  );

  test("el mensaje sigue a la vista cuando llegan los datos y pasa a Con datos", async () => {
    const servidor = await conDatos();
    fireEvent.click(botones("Marcar como leído")[0] as HTMLButtonElement);
    await responderCambio(servidor, "POST", 1, json({ error: "x" }, 404));
    await responderCarga(servidor, 2, { pendientes: [], leidos: [EMMA] }, 1);
    await waitFor(() =>
      expect(apagado(botones("Devolver a pendiente")[0] as HTMLElement)).toBe(false),
    );
    expect(screen.getByText("Ese libro ya no existe")).toBeTruthy();
  });

  test("el mensaje sigue a la vista si la página pasa a Vacía", async () => {
    const servidor = await conDatos({ pendientes: [DUNE], leidos: [] }, 0);
    fireEvent.click(screen.getByRole("button", { name: "Marcar como leído" }));
    await responderCambio(servidor, "POST", 1, json({ error: "x" }, 404));
    await responderCarga(servidor, 2, VACIAS, 0);
    expect(await screen.findByText("Aún no hay libros. Añade el primero")).toBeTruthy();
    const aviso = screen.getByText("Ese libro ya no existe");
    expect(antes(screen.getByText("Este año llevas 0 libros leídos"), aviso)).toBe(true);
  });

  test("el mensaje sigue a la vista si la página pasa a Con error, debajo del encabezado", async () => {
    const servidor = await conDatos();
    fireEvent.click(botones("Marcar como leído")[0] as HTMLButtonElement);
    await responderCambio(servidor, "POST", 1, new TypeError("Failed to fetch"));
    await fallarCarga(servidor, 2);
    expect(await screen.findByText("No se pudieron cargar tus libros")).toBeTruthy();
    const aviso = screen.getByText("No se pudo guardar el cambio. Inténtalo de nuevo");
    expect(antes(screen.getByRole("heading", { level: 1 }), aviso)).toBe(true);
    expect(screen.queryByText(/Este año llevas/)).toBeNull();
  });

  test("«Reintentar» quita el mensaje", async () => {
    const servidor = await conDatos();
    fireEvent.click(botones("Marcar como leído")[0] as HTMLButtonElement);
    await responderCambio(servidor, "POST", 1, json({ error: "x" }, 404));
    await fallarCarga(servidor, 2);
    fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(screen.queryByText("Ese libro ya no existe")).toBeNull());
  });

  test("la siguiente pulsación de marcar o devolver quita el mensaje", async () => {
    const servidor = await conDatos();
    fireEvent.click(botones("Marcar como leído")[0] as HTMLButtonElement);
    await responderCambio(servidor, "POST", 1, json({ error: "x" }, 404));
    await responderCarga(servidor, 2, LISTAS, 1);
    await waitFor(() =>
      expect(apagado(botones("Devolver a pendiente")[0] as HTMLElement)).toBe(false),
    );
    expect(screen.getByText("Ese libro ya no existe")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Devolver a pendiente" }));
    await waitFor(() => expect(screen.queryByText("Ese libro ya no existe")).toBeNull());
  });
});

describe("el foco se ve siempre", () => {
  test("el botón pulsado conserva el foco mientras se guarda y se pide de nuevo", async () => {
    const servidor = await conDatos();
    const marcar = botones("Marcar como leído")[0] as HTMLButtonElement;
    marcar.focus();
    fireEvent.click(marcar);
    await responderCambio(servidor, "POST", 1, json({}));
    await waitFor(() => expect(servidor.de("GET", "/api/libros")).toHaveLength(2));
    expect(document.activeElement).toBe(marcar);
  });

  test("al llegar los datos, el foco va al botón del libro, que ya está en la otra lista", async () => {
    const servidor = await conDatos();
    const marcar = botones("Marcar como leído")[0] as HTMLButtonElement;
    marcar.focus();
    fireEvent.click(marcar);
    await responderCambio(servidor, "POST", 1, json({}));
    const hoy = libro(1, "Dune", "Frank Herbert", "2026-12-22");
    await responderCarga(servidor, 2, { pendientes: [], leidos: [hoy, EMMA] }, 2);
    const devolver = await screen.findAllByRole("button", { name: "Devolver a pendiente" });
    await waitFor(() => expect(document.activeElement).toBe(devolver[0]));
    expect(devolver[0]?.getAttribute("data-libro")).toBe("1");
    expect(apagado(devolver[0] as HTMLElement)).toBe(false);
  });

  test("si el libro ya no está, el foco va al encabezado", async () => {
    const servidor = await conDatos();
    const marcar = botones("Marcar como leído")[0] as HTMLButtonElement;
    marcar.focus();
    fireEvent.click(marcar);
    await responderCambio(servidor, "POST", 1, json({ error: "x" }, 404));
    await responderCarga(servidor, 2, { pendientes: [], leidos: [EMMA] }, 1);
    await screen.findByText("Ese libro ya no existe");
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 })),
    );
  });

  test("tras «Reintentar» el foco pasa a «Cargando…» y después al encabezado", async () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    await fallarCarga(servidor, 1);
    const reintentar = await screen.findByRole("button", { name: "Reintentar" });
    reintentar.focus();
    fireEvent.click(reintentar);
    const cargando = await screen.findByRole("status");
    await waitFor(() => expect(document.activeElement).toBe(cargando));
    await responderCarga(servidor, 2, LISTAS, 1);
    await screen.findByRole("heading", { name: "Pendientes" });
    await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("heading", { level: 1 })),
    );
  });

  test("si el cambio se guarda pero la nueva carga falla, el foco va a «Reintentar»", async () => {
    const servidor = await conDatos();
    const marcar = botones("Marcar como leído")[0] as HTMLButtonElement;
    marcar.focus();
    fireEvent.click(marcar);
    await responderCambio(servidor, "POST", 1, json({}));
    await fallarCarga(servidor, 2);
    const reintentar = await screen.findByRole("button", { name: "Reintentar" });
    await waitFor(() => expect(document.activeElement).toBe(reintentar));
  });

  test("si la carga falla otra vez, el foco vuelve a «Reintentar»", async () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    await fallarCarga(servidor, 1);
    fireEvent.click(await screen.findByRole("button", { name: "Reintentar" }));
    await fallarCarga(servidor, 2);
    const otra = await screen.findByRole("button", { name: "Reintentar" });
    await waitFor(() => expect(document.activeElement).toBe(otra));
  });

  test("no le quita el foco al lector que ya se fue a otro botón", async () => {
    const ubik = libro(3, "Ubik", "Philip K. Dick");
    const servidor = await conDatos({ pendientes: [DUNE, ubik], leidos: [] }, 0);
    const [primero, segundo] = botones("Marcar como leído") as HTMLButtonElement[];
    (primero as HTMLButtonElement).focus();
    fireEvent.click(primero as HTMLButtonElement);
    (segundo as HTMLButtonElement).focus();
    await responderCambio(servidor, "POST", 1, json({}));
    await responderCarga(servidor, 2, { pendientes: [ubik], leidos: [] }, 0);
    await waitFor(() => expect(botones("Marcar como leído")).toHaveLength(1));
    expect(document.activeElement).toBe(botones("Marcar como leído")[0]);
  });
});
