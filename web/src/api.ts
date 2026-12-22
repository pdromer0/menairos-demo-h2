import { esFechaIso } from "./formato";

/** A book as `GET /api/libros` returns it (diseno.md §API). */
export interface Libro {
  id: number;
  titulo: string;
  autor: string;
  fecha_lectura: string | null;
}

export interface Resumen {
  anio: number;
  total: number;
}

/** What the page shows: the two lists and the count, from the two `GET` routes together. */
export interface Datos {
  pendientes: Libro[];
  leidos: Libro[];
  resumen: Resumen;
}

export type Accion = "leido" | "pendiente";

/** How a change ended: saved (200), the book is gone (404), or anything else. */
export type ResultadoCambio = "guardado" | "no-existe" | "fallo";

function esObjeto(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function esEntero(valor: unknown): valor is number {
  return typeof valor === "number" && Number.isSafeInteger(valor);
}

function leerLibro(valor: unknown, leido: boolean): Libro {
  if (
    !esObjeto(valor) ||
    !esEntero(valor.id) ||
    typeof valor.titulo !== "string" ||
    typeof valor.autor !== "string"
  ) {
    throw new Error("libro con una forma que no es la del contrato");
  }
  // A book is read if and only if it has a reading date.
  const { id, titulo, autor, fecha_lectura: fecha } = valor;
  if (leido && esFechaIso(fecha)) {
    return { id, titulo, autor, fecha_lectura: fecha };
  }
  if (!leido && fecha === null) {
    return { id, titulo, autor, fecha_lectura: null };
  }
  throw new Error("libro cuya fecha de lectura no cuadra con su lista");
}

function leerLista(valor: unknown, leido: boolean): Libro[] {
  if (!Array.isArray(valor)) {
    throw new Error("lista de libros que no es una lista");
  }
  return valor.map((libro) => leerLibro(libro, leido));
}

function leerResumen(valor: unknown): Resumen {
  if (!esObjeto(valor) || !esEntero(valor.anio) || !esEntero(valor.total) || valor.total < 0) {
    throw new Error("resumen con una forma que no es la del contrato");
  }
  return { anio: valor.anio, total: valor.total };
}

async function pedirJson(ruta: string, signal: AbortSignal): Promise<unknown> {
  const respuesta = await fetch(ruta, {
    signal,
    cache: "no-store",
    headers: { Accept: "application/json" },
  });
  if (!respuesta.ok) {
    throw new Error(`${ruta} respondió ${respuesta.status}`);
  }
  return respuesta.json();
}

/** Called as soon as the summary has answered: with it, or with null if it failed. */
export type AlResumen = (resumen: Resumen | null) => void;

/**
 * Asks for `GET /api/libros` and `GET /api/resumen`. Rejects if either fails or answers with
 * anything but the contract: what the page shows is only ever what the API returned.
 * `alResumen` is told what the summary alone did (the page title follows it, not the lists), and
 * `signalResumen` (by default `signal`) is the one the summary request listens to: the page keeps
 * the summary going when only the lists failed, because the title still wants its answer.
 */
export async function pedirDatos(
  signal: AbortSignal,
  alResumen?: AlResumen,
  signalResumen: AbortSignal = signal,
): Promise<Datos> {
  const pedirResumen = async (): Promise<Resumen> => {
    let resumen: Resumen;
    try {
      resumen = leerResumen(await pedirJson("/api/resumen", signalResumen));
    } catch (error) {
      alResumen?.(null);
      throw error;
    }
    alResumen?.(resumen);
    return resumen;
  };
  const [libros, resumen] = await Promise.all([pedirJson("/api/libros", signal), pedirResumen()]);
  if (!esObjeto(libros)) {
    throw new Error("/api/libros no devolvió un objeto");
  }
  return {
    pendientes: leerLista(libros.pendientes, false),
    leidos: leerLista(libros.leidos, true),
    resumen,
  };
}

/** How adding a book ended: created (201), refused with the API's own message (422), or failed. */
export type ResultadoAlta =
  { tipo: "creado" } | { tipo: "rechazado"; mensaje: string } | { tipo: "fallo" };

/**
 * `POST /api/libros` with what the reader typed, as it is: the API trims and validates it (the
 * page's own check does not count). Never rejects. A 422 whose body has no text `error` is a plain
 * failure, so the page never shows anything but what the API said.
 */
export async function crearLibro(titulo: string, autor: string): Promise<ResultadoAlta> {
  try {
    const respuesta = await fetch("/api/libros", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ titulo, autor }),
    });
    if (respuesta.status === 201) {
      return { tipo: "creado" };
    }
    if (respuesta.status === 422) {
      const cuerpo: unknown = await respuesta.json();
      if (esObjeto(cuerpo) && typeof cuerpo.error === "string" && cuerpo.error.trim() !== "") {
        return { tipo: "rechazado", mensaje: cuerpo.error };
      }
    }
    return { tipo: "fallo" };
  } catch {
    return { tipo: "fallo" };
  }
}

/** `POST` («leido») or `DELETE` («pendiente») on `/api/libros/{id}/leido`. Never rejects. */
export async function cambiarLectura(id: number, accion: Accion): Promise<ResultadoCambio> {
  try {
    const respuesta = await fetch(`/api/libros/${encodeURIComponent(String(id))}/leido`, {
      method: accion === "leido" ? "POST" : "DELETE",
      headers: { Accept: "application/json" },
    });
    if (respuesta.ok) {
      return "guardado";
    }
    return respuesta.status === 404 ? "no-existe" : "fallo";
  } catch {
    return "fallo";
  }
}
