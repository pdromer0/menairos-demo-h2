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

/**
 * Asks for `GET /api/libros` and `GET /api/resumen`. Rejects if either fails or answers with
 * anything but the contract: what the page shows is only ever what the API returned.
 */
export async function pedirDatos(signal: AbortSignal): Promise<Datos> {
  const [libros, resumen] = await Promise.all([
    pedirJson("/api/libros", signal),
    pedirJson("/api/resumen", signal),
  ]);
  if (!esObjeto(libros)) {
    throw new Error("/api/libros no devolvió un objeto");
  }
  return {
    pendientes: leerLista(libros.pendientes, false),
    leidos: leerLista(libros.leidos, true),
    resumen: leerResumen(resumen),
  };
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
