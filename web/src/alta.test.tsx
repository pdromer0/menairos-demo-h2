import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";
import { AltaDeLibro } from "./alta";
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
const NUEVO = libro(3, "Solaris", "Stanisław Lem");
const LISTAS: Listas = { pendientes: [DUNE], leidos: [EMMA] };
const CON_NUEVO: Listas = { pendientes: [DUNE, NUEVO], leidos: [EMMA] };
const VACIAS: Listas = { pendientes: [], leidos: [] };

const MENSAJE_FALLO = "No se pudo añadir el libro. Inténtalo de nuevo";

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

/** Opens the page and gets it to «Con datos» (or «Vacía», with no books). */
async function conDatos(listas: Listas = LISTAS, total = 1) {
  const servidor = fetchPendiente();
  render(<Lecturas />);
  await responderCarga(servidor, 1, listas, total);
  await screen.findByRole("form", { name: "Añadir un libro" });
  await waitFor(() => expect(screen.queryByText("Cargando…")).toBeNull());
  return servidor;
}

function campo(nombre: "Título" | "Autor"): HTMLInputElement {
  return screen.getByLabelText(nombre) as HTMLInputElement;
}

function escribir(titulo: string, autor: string) {
  fireEvent.change(campo("Título"), { target: { value: titulo } });
  fireEvent.change(campo("Autor"), { target: { value: autor } });
}

function boton(): HTMLElement {
  return screen.getByRole("button", { name: "Añadir" });
}

function apagado(elemento: HTMLElement): boolean {
  return elemento.getAttribute("aria-disabled") === "true";
}

/** Waits for the `n`-th `POST /api/libros` and answers it. */
async function responderAlta(servidor: Servidor, n: number, respuesta: Response | Error) {
  await waitFor(() => expect(servidor.de("POST", "/api/libros")).toHaveLength(n));
  await act(async () => {
    servidor.nesima("POST", "/api/libros", n).responder(respuesta);
  });
}

function altas(servidor: Servidor) {
  return servidor.de("POST", "/api/libros");
}

describe("el formulario", () => {
  test("está entre el recuento y las listas, con «Título», «Autor» y «Añadir»", async () => {
    await conDatos();
    const formulario = screen.getByRole("form", { name: "Añadir un libro" });
    expect(within(formulario).getByLabelText("Título")).toBe(campo("Título"));
    expect(within(formulario).getByLabelText("Autor")).toBe(campo("Autor"));
    expect(within(formulario).getByRole("button", { name: "Añadir" })).toBe(boton());
    const recuento = screen.getByText("Este año llevas 1 libro leído");
    const pendientes = screen.getByRole("region", { name: "Pendientes" });
    expect(recuento.compareDocumentPosition(formulario) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(formulario.compareDocumentPosition(pendientes) & Node.DOCUMENT_POSITION_FOLLOWING).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  test("cada campo tiene su etiqueta visible, y los dos empiezan vacíos", async () => {
    await conDatos();
    for (const nombre of ["Título", "Autor"] as const) {
      const etiqueta = screen.getByText(nombre, { selector: "label" });
      expect(etiqueta.getAttribute("for")).toBe(campo(nombre).id);
      expect(campo(nombre).value).toBe("");
    }
  });

  test("«Añadir» envía el formulario, así que Intro en un campo equivale a pulsarlo", async () => {
    // jsdom does not turn the Intro key into a submit; the browser test presses the real key.
    const servidor = await conDatos();
    expect((boton() as HTMLButtonElement).type).toBe("submit");
    expect(boton().closest("form")).toBe(campo("Título").closest("form"));
    escribir("Solaris", "Stanisław Lem");
    fireEvent.submit(screen.getByRole("form", { name: "Añadir un libro" }));
    await waitFor(() => expect(altas(servidor)).toHaveLength(1));
  });

  test("también está en «Cargando…», la primera vez", () => {
    fetchPendiente();
    render(<Lecturas />);
    expect(screen.getByText("Cargando…")).toBeTruthy();
    expect(campo("Título")).toBeTruthy();
    expect(boton()).toBeTruthy();
  });
});

describe("Listo, con un campo vacío", () => {
  test.each([
    ["el título vacío", "", "Frank Herbert", ["Título"]],
    ["el autor vacío", "Dune", "", ["Autor"]],
    ["el título con solo espacios", "   ", "Frank Herbert", ["Título"]],
    ["el autor con solo espacios", "Dune", " \t ", ["Autor"]],
    ["los dos vacíos", "", "  ", ["Título", "Autor"]],
  ] as const)(
    "con %s no envía nada y dice qué falta junto a cada campo",
    async (_n, titulo, autor, faltan) => {
      const servidor = await conDatos();
      escribir(titulo, autor);
      fireEvent.click(boton());
      expect(altas(servidor)).toHaveLength(0);
      for (const nombre of ["Título", "Autor"] as const) {
        const campoVacio = campo(nombre);
        const mensaje = nombre === "Título" ? "Escribe el título" : "Escribe el autor";
        if ((faltan as readonly string[]).includes(nombre)) {
          expect(campoVacio.getAttribute("aria-invalid")).toBe("true");
          const descripcion = campoVacio.getAttribute("aria-describedby");
          expect(descripcion).not.toBeNull();
          expect(document.getElementById(descripcion as string)?.textContent).toBe(mensaje);
          // Next to the field: in the same block as the field itself.
          expect(campoVacio.parentElement?.textContent).toContain(mensaje);
        } else {
          expect(campoVacio.getAttribute("aria-invalid")).toBe("false");
          expect(screen.queryByText(mensaje)).toBeNull();
        }
      }
      expect(apagado(boton())).toBe(false);
    },
  );

  test("lo escrito se conserva", async () => {
    await conDatos();
    escribir("   ", "Frank Herbert");
    fireEvent.click(boton());
    expect(campo("Título").value).toBe("   ");
    expect(campo("Autor").value).toBe("Frank Herbert");
  });
});

describe("Con error, por un campo vacío", () => {
  test("cambia los mensajes por lo que falta ahora, sin enviar", async () => {
    const servidor = await conDatos();
    escribir("", "Frank Herbert");
    fireEvent.click(boton());
    expect(screen.getByText("Escribe el título")).toBeTruthy();
    escribir("Dune", "");
    fireEvent.click(boton());
    expect(screen.queryByText("Escribe el título")).toBeNull();
    expect(screen.getByText("Escribe el autor")).toBeTruthy();
    expect(altas(servidor)).toHaveLength(0);
  });

  test("con los dos rellenos quita los mensajes y envía", async () => {
    const servidor = await conDatos();
    escribir("", "");
    fireEvent.click(boton());
    expect(screen.getByText("Escribe el título")).toBeTruthy();
    expect(screen.getByText("Escribe el autor")).toBeTruthy();
    escribir("Dune", "Frank Herbert");
    fireEvent.click(boton());
    expect(screen.queryByText("Escribe el título")).toBeNull();
    expect(screen.queryByText("Escribe el autor")).toBeNull();
    await waitFor(() => expect(altas(servidor)).toHaveLength(1));
  });
});

describe("Enviando", () => {
  test("envía POST /api/libros con lo escrito y desactiva «Añadir»", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    expect(apagado(boton())).toBe(false);
    fireEvent.click(boton());
    await waitFor(() => expect(altas(servidor)).toHaveLength(1));
    expect(JSON.parse(altas(servidor)[0]?.cuerpo ?? "null")).toEqual({
      titulo: "Solaris",
      autor: "Stanisław Lem",
    });
    expect(apagado(boton())).toBe(true);
  });

  test("dos clics seguidos crean un solo libro", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    fireEvent.click(boton());
    await act(async () => {});
    expect(altas(servidor)).toHaveLength(1);
  });

  test("Intro (el envío del formulario) mientras se envía tampoco crea otro", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    fireEvent.submit(screen.getByRole("form", { name: "Añadir un libro" }));
    fireEvent.submit(screen.getByRole("form", { name: "Añadir un libro" }));
    await act(async () => {});
    expect(altas(servidor)).toHaveLength(1);
  });

  test("lo que se escribe mientras se envía no se acepta, y el botón sigue con el foco", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    boton().focus();
    fireEvent.click(boton());
    expect(campo("Título").readOnly).toBe(true);
    expect(campo("Autor").readOnly).toBe(true);
    fireEvent.change(campo("Título"), { target: { value: "Otro" } });
    expect(campo("Título").value).toBe("Solaris");
    expect(document.activeElement).toBe(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
  });

  test("si el efecto se repite con un `alAnadir` nuevo, no se vuelve a enviar", async () => {
    const servidor = fetchPendiente();
    const { rerender } = render(<AltaDeLibro alAnadir={() => {}} />);
    fireEvent.change(campo("Título"), { target: { value: "Solaris" } });
    fireEvent.change(campo("Autor"), { target: { value: "Stanisław Lem" } });
    fireEvent.click(boton());
    rerender(<AltaDeLibro alAnadir={() => {}} />);
    rerender(<AltaDeLibro alAnadir={() => {}} />);
    await act(async () => {});
    expect(altas(servidor)).toHaveLength(1);
  });
});

describe("la página se cierra mientras se envía", () => {
  test("el 201 que llega después no pide datos ni falla", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await waitFor(() => expect(altas(servidor)).toHaveLength(1));
    cleanup();
    await act(async () => {
      servidor.nesima("POST", "/api/libros", 1).responder(json(NUEVO, 201));
    });
    expect(servidor.de("GET", "/api/libros")).toHaveLength(1);
  });
});

describe("La API responde 201", () => {
  test("vacía los campos, pone el foco en «Título» y reactiva «Añadir»", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
    expect(campo("Título").value).toBe("");
    expect(campo("Autor").value).toBe("");
    expect(document.activeElement).toBe(campo("Título"));
    expect(apagado(boton())).toBe(false);
    expect(campo("Título").readOnly).toBe(false);
  });

  test("la página vuelve a pedir los datos y el libro aparece al final de los pendientes", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
    await responderCarga(servidor, 2, CON_NUEVO, 1);
    const pendientes = within(screen.getByRole("region", { name: "Pendientes" }));
    const titulos = pendientes.getAllByRole("listitem").map((fila) => fila.textContent);
    expect(titulos).toHaveLength(2);
    expect(titulos[0]).toContain("Dune");
    expect(titulos[1]).toContain("Solaris");
    expect(titulos[1]).toContain("Stanisław Lem");
  });

  test("el alta por sí sola no cambia el recuento", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
    // The data are asked for again, but until they arrive the count is the old one…
    expect(screen.getByText("Este año llevas 1 libro leído")).toBeTruthy();
    await responderCarga(servidor, 2, CON_NUEVO, 1);
    // …and what the API says is what the page shows, so a book added as pending leaves it alone.
    expect(screen.getByText("Este año llevas 1 libro leído")).toBeTruthy();
  });

  test("mientras llegan los datos, la página sigue enseñando los de antes", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
    await waitFor(() => expect(servidor.de("GET", "/api/libros")).toHaveLength(2));
    expect(screen.queryByText("Cargando…")).toBeNull();
    expect(screen.getByText("Dune")).toBeTruthy();
    expect(screen.queryByText("Solaris")).toBeNull();
  });

  test("se puede añadir otro libro enseguida, con una segunda petición", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
    escribir("Ubik", "Philip K. Dick");
    fireEvent.click(boton());
    await responderAlta(servidor, 2, json(libro(4, "Ubik", "Philip K. Dick"), 201));
    expect(JSON.parse(altas(servidor)[1]?.cuerpo ?? "null")).toEqual({
      titulo: "Ubik",
      autor: "Philip K. Dick",
    });
  });
});

describe("La API responde 422", () => {
  test("se ve el mensaje de la API, se conserva lo escrito y «Añadir» vuelve a estar activo", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json({ error: "El título pasa de 200 caracteres" }, 422));
    expect(screen.getByText("El título pasa de 200 caracteres")).toBeTruthy();
    expect(campo("Título").value).toBe("Solaris");
    expect(campo("Autor").value).toBe("Stanisław Lem");
    expect(apagado(boton())).toBe(false);
    expect(servidor.de("GET", "/api/libros")).toHaveLength(1);
  });

  test("el mensaje se pinta como texto, nunca como HTML", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json({ error: "<b>hola</b>" }, 422));
    const formulario = screen.getByRole("form", { name: "Añadir un libro" });
    expect(within(formulario).getByText("<b>hola</b>")).toBeTruthy();
    expect(formulario.querySelector("b")).toBeNull();
  });

  test("se puede corregir y volver a enviar: se quita el mensaje", async () => {
    const servidor = await conDatos();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json({ error: "El autor no es válido" }, 422));
    fireEvent.change(campo("Autor"), { target: { value: "Lem" } });
    fireEvent.click(boton());
    expect(screen.queryByText("El autor no es válido")).toBeNull();
    await responderAlta(servidor, 2, json(NUEVO, 201));
    expect(JSON.parse(altas(servidor)[1]?.cuerpo ?? "null")).toEqual({
      titulo: "Solaris",
      autor: "Lem",
    });
  });
});

describe("Falla el envío", () => {
  test.each([
    ["un 500", json({ error: "x" }, 500)],
    ["un 404", json({ error: "x" }, 404)],
    ["un 422 sin el mensaje de la API", new Response("no es JSON", { status: 422 })],
    ["la red caída", new TypeError("Failed to fetch")],
  ])(
    "con %s se ve el mensaje fijo, se conserva lo escrito y «Añadir» vuelve a estar activo",
    async (_n, respuesta) => {
      const servidor = await conDatos();
      escribir("Solaris", "Stanisław Lem");
      fireEvent.click(boton());
      await responderAlta(servidor, 1, respuesta);
      expect(screen.getByText(MENSAJE_FALLO)).toBeTruthy();
      expect(campo("Título").value).toBe("Solaris");
      expect(campo("Autor").value).toBe("Stanisław Lem");
      expect(apagado(boton())).toBe(false);
      expect(servidor.de("GET", "/api/libros")).toHaveLength(1);
    },
  );
});

describe("la página, al añadirse un libro", () => {
  test("en Cargando pide los datos otra vez, y la respuesta de la primera petición ya no vale", async () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
    await waitFor(() => expect(servidor.de("GET", "/api/libros")).toHaveLength(2));
    expect(servidor.nesima("GET", "/api/libros", 1).senal?.aborted).toBe(true);
    // The first answer, which does not have the new book, arrives late and is ignored.
    await act(async () => {
      servidor.nesima("GET", "/api/libros", 1).responder(json(LISTAS));
      servidor.nesima("GET", "/api/resumen", 1).responder(json({ anio: 2026, total: 1 }));
    });
    expect(screen.getByText("Cargando…")).toBeTruthy();
    await responderCarga(servidor, 2, CON_NUEVO, 1);
    expect(screen.getByText("Solaris")).toBeTruthy();
  });

  test("en Vacía pasa a Cargando y, al llegar los datos, enseña el libro", async () => {
    const servidor = await conDatos(VACIAS, 0);
    expect(screen.getByText("Aún no hay libros. Añade el primero")).toBeTruthy();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
    await waitFor(() => expect(servidor.de("GET", "/api/libros")).toHaveLength(2));
    await responderCarga(servidor, 2, { pendientes: [NUEVO], leidos: [] }, 0);
    expect(screen.queryByText("Aún no hay libros. Añade el primero")).toBeNull();
    expect(screen.getByText("Solaris")).toBeTruthy();
    expect(screen.getByText("Este año llevas 0 libros leídos")).toBeTruthy();
  });

  test("en Con error pasa a «Cargando…» y pide los datos", async () => {
    const servidor = fetchPendiente();
    render(<Lecturas />);
    await waitFor(() => expect(servidor.de("GET", "/api/libros")).toHaveLength(1));
    await act(async () => {
      servidor.nesima("GET", "/api/libros", 1).responder(json({ error: "x" }, 500));
      servidor.nesima("GET", "/api/resumen", 1).responder(json({ anio: 2026, total: 0 }));
    });
    await screen.findByText("No se pudieron cargar tus libros");
    expect(boton()).toBeTruthy();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
    await waitFor(() => expect(servidor.de("GET", "/api/libros")).toHaveLength(2));
    expect(screen.getByText("Cargando…")).toBeTruthy();
    expect(screen.queryByText("No se pudieron cargar tus libros")).toBeNull();
    await responderCarga(servidor, 2, CON_NUEVO, 1);
    expect(screen.getByText("Solaris")).toBeTruthy();
  });

  test("en Guardando espera a que se resuelva el cambio, y entonces pide los datos una sola vez", async () => {
    const servidor = await conDatos();
    fireEvent.click(screen.getByRole("button", { name: "Marcar como leído" }));
    await waitFor(() => expect(servidor.de("POST", "/api/libros/1/leido")).toHaveLength(1));
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    await responderAlta(servidor, 1, json(NUEVO, 201));
    // Still saving the change: no new request for the data yet.
    expect(servidor.de("GET", "/api/libros")).toHaveLength(1);
    expect(screen.queryByText("Cargando…")).toBeNull();
    await act(async () => {
      servidor.nesima("POST", "/api/libros/1/leido", 1).responder(json({ ...DUNE }));
    });
    await responderCarga(
      servidor,
      2,
      { pendientes: [NUEVO], leidos: [{ ...DUNE, fecha_lectura: "2026-12-22" }, EMMA] },
      2,
    );
    expect(servidor.de("GET", "/api/libros")).toHaveLength(2);
    expect(screen.getByText("Solaris")).toBeTruthy();
  });

  test("quita el mensaje de un cambio que no se guardó", async () => {
    const servidor = await conDatos();
    fireEvent.click(screen.getByRole("button", { name: "Marcar como leído" }));
    await waitFor(() => expect(servidor.de("POST", "/api/libros/1/leido")).toHaveLength(1));
    await act(async () => {
      servidor.nesima("POST", "/api/libros/1/leido", 1).responder(json({ error: "x" }, 500));
    });
    await responderCarga(servidor, 2, LISTAS, 1);
    expect(screen.getByText("No se pudo guardar el cambio. Inténtalo de nuevo")).toBeTruthy();
    escribir("Solaris", "Stanisław Lem");
    fireEvent.click(boton());
    // An add that fails is not an added book: the message stays.
    await responderAlta(servidor, 1, json({ error: "x" }, 500));
    expect(screen.getByText("No se pudo guardar el cambio. Inténtalo de nuevo")).toBeTruthy();
    fireEvent.click(boton());
    await responderAlta(servidor, 2, json(NUEVO, 201));
    expect(screen.queryByText("No se pudo guardar el cambio. Inténtalo de nuevo")).toBeNull();
  });
});

describe("el foco, el teclado y el texto", () => {
  test("los campos y el botón se alcanzan en orden, antes que los botones de las listas", async () => {
    await conDatos();
    const orden = Array.from(document.querySelectorAll<HTMLElement>("input, button")).map(
      (e) => e.getAttribute("name") ?? e.textContent,
    );
    expect(orden).toEqual([
      "titulo",
      "autor",
      "Añadir",
      "Marcar como leído",
      "Devolver a pendiente",
    ]);
  });

  test("no hay tabindex ni outline: el foco lo pone y lo enseña el navegador", async () => {
    await conDatos();
    for (const elemento of [campo("Título"), campo("Autor"), boton()]) {
      expect(elemento.hasAttribute("tabindex")).toBe(false);
    }
  });

  test("el libro nuevo, con HTML en el título, se pinta como texto", async () => {
    const servidor = await conDatos();
    escribir("<b>hola</b>", "<img src=x onerror=alert(1)>");
    fireEvent.click(boton());
    await responderAlta(
      servidor,
      1,
      json(libro(5, "<b>hola</b>", "<img src=x onerror=alert(1)>"), 201),
    );
    await responderCarga(
      servidor,
      2,
      {
        pendientes: [DUNE, libro(5, "<b>hola</b>", "<img src=x onerror=alert(1)>")],
        leidos: [EMMA],
      },
      1,
    );
    const pendientes = screen.getByRole("region", { name: "Pendientes" });
    expect(within(pendientes).getByText("<b>hola</b>")).toBeTruthy();
    expect(pendientes.querySelector("b")).toBeNull();
    expect(pendientes.querySelector("img")).toBeNull();
  });
});
