import { vi } from "vitest";
import type { Libro } from "./api";

// Test helpers: a `fetch` that answers from a list of fixed replies, so no test touches a network.

export function json(cuerpo: unknown, estado = 200): Response {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "Content-Type": "application/json" },
  });
}

export function libro(id: number, titulo: string, autor: string, fecha?: string): Libro {
  return { id, titulo, autor, fecha_lectura: fecha ?? null };
}

export interface Llamada {
  metodo: string;
  ruta: string;
  senal: AbortSignal | undefined;
  /** The request body, if it had one. */
  cuerpo: string | undefined;
  responder: (respuesta: Response | Error) => void;
}

/**
 * Replaces the global `fetch`. Every call is kept in `llamadas` and stays pending until the test
 * answers it with `responder`, so a test decides which answer arrives and when.
 */
export function fetchPendiente() {
  const llamadas: Llamada[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn((entrada: string, opciones?: RequestInit) => {
      return new Promise<Response>((resolver, rechazar) => {
        llamadas.push({
          metodo: opciones?.method ?? "GET",
          ruta: entrada,
          senal: opciones?.signal ?? undefined,
          cuerpo: typeof opciones?.body === "string" ? opciones.body : undefined,
          responder: (respuesta) => {
            if (respuesta instanceof Error) {
              rechazar(respuesta);
            } else {
              resolver(respuesta);
            }
          },
        });
      });
    }),
  );
  return {
    llamadas,
    /** The calls to `metodo ruta` made so far, oldest first. */
    de(metodo: string, ruta: string): Llamada[] {
      return llamadas.filter((llamada) => llamada.metodo === metodo && llamada.ruta === ruta);
    },
    /** The `n`-th call (from 1) to `metodo ruta`; fails the test if it was not made. */
    nesima(metodo: string, ruta: string, n: number): Llamada {
      const llamada = llamadas.filter((l) => l.metodo === metodo && l.ruta === ruta)[n - 1];
      if (llamada === undefined) {
        throw new Error(`no hubo una llamada ${n} a ${metodo} ${ruta}`);
      }
      return llamada;
    },
  };
}
