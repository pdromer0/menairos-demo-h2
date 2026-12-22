// The page's <title>: hito-1.md §Título con el año, one function for its table.
// It follows `GET /api/resumen` alone. «Sin año» is `anio === null`; «Con año» is a number.
// Only the answer to the last request counts: `ultima` is the number of the last time the
// summary was asked for, and an answer for an older one is ignored.

export const TITULO_BASE = "Mis lecturas";

export interface EstadoTitulo {
  /** The year of the last accepted answer; null while there has been none (Sin año). */
  anio: number | null;
  /** The number of the last time the summary was asked for. */
  ultima: number;
}

export type EventoTitulo =
  | { tipo: "pide"; solicitud: number }
  | { tipo: "llega"; solicitud: number; anio: number }
  | { tipo: "falla"; solicitud: number };

export const tituloInicial: EstadoTitulo = { anio: null, ultima: 0 };

/** «Mis lecturas» in Sin año, «Mis lecturas · AAAA» in Con año. */
export function tituloDe(estado: EstadoTitulo): string {
  return estado.anio === null ? TITULO_BASE : `${TITULO_BASE} · ${estado.anio}`;
}

export function reducirTitulo(estado: EstadoTitulo, evento: EventoTitulo): EstadoTitulo {
  switch (evento.tipo) {
    case "pide":
      // The year, if there is one, stays while the summary is asked for again.
      return { ...estado, ultima: evento.solicitud };

    case "llega":
      if (evento.solicitud !== estado.ultima) {
        return estado;
      }
      return { ...estado, anio: evento.anio };

    case "falla":
      // Sin año stays Sin año and Con año keeps the last year received: nothing changes.
      return estado;
  }
}
