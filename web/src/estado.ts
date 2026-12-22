import type { Accion, Datos, ResultadoCambio } from "./api";

// The page's state machine: hito-1.md §Estados de la página, one function per table.
// `reducir` is pure. «Pide los datos» is raising `solicitud`: the component asks for the data
// whenever it changes, and an answer for an older `solicitud` is ignored here.

export type Fase = "cargando" | "vacia" | "con-datos" | "guardando" | "con-error";

export const MENSAJE_NO_EXISTE = "Ese libro ya no existe";
export const MENSAJE_NO_GUARDADO = "No se pudo guardar el cambio. Inténtalo de nuevo";

export interface Cambio {
  id: number;
  accion: Accion;
}

export interface Estado {
  fase: Fase;
  /** The number of the last time the data was asked for. */
  solicitud: number;
  /** What is on screen: null while loading the first time, and in `con-error`. */
  datos: Datos | null;
  /** Why the last change was not saved; stays until the reader's next action. */
  mensaje: string | null;
  /** The change in flight; set only in `guardando`. */
  cambio: Cambio | null;
}

export type Evento =
  | { tipo: "datos"; solicitud: number; datos: Datos }
  | { tipo: "fallo-carga"; solicitud: number }
  | { tipo: "reintentar" }
  | { tipo: "cambiar"; id: number; accion: Accion }
  | { tipo: "cambio-resuelto"; resultado: ResultadoCambio }
  | { tipo: "libro-anadido" };

export const estadoInicial: Estado = {
  fase: "cargando",
  solicitud: 1,
  datos: null,
  mensaje: null,
  cambio: null,
};

export function hayLibros(datos: Datos): boolean {
  return datos.pendientes.length + datos.leidos.length > 0;
}

/** True when the lists' buttons work: only in `con-datos`. */
export function puedeCambiar(estado: Estado): boolean {
  return estado.fase === "con-datos";
}

/** Goes to `cargando` and asks for the data again, keeping what is on screen. */
function pedirOtraVez(estado: Estado, cambios: Partial<Estado> = {}): Estado {
  return { ...estado, ...cambios, fase: "cargando", solicitud: estado.solicitud + 1, cambio: null };
}

export function reducir(estado: Estado, evento: Evento): Estado {
  switch (evento.tipo) {
    case "datos":
      // Only the last request counts, and only while loading.
      if (estado.fase !== "cargando" || evento.solicitud !== estado.solicitud) {
        return estado;
      }
      return {
        ...estado,
        fase: hayLibros(evento.datos) ? "con-datos" : "vacia",
        datos: evento.datos,
      };

    case "fallo-carga":
      if (estado.fase !== "cargando" || evento.solicitud !== estado.solicitud) {
        return estado;
      }
      // «Con error» has no lists and no count, so what was on screen goes.
      return { ...estado, fase: "con-error", datos: null };

    case "reintentar":
      if (estado.fase !== "con-error") {
        return estado;
      }
      return pedirOtraVez(estado, { mensaje: null, datos: null });

    case "cambiar":
      if (estado.fase !== "con-datos") {
        return estado;
      }
      return {
        ...estado,
        fase: "guardando",
        mensaje: null,
        cambio: { id: evento.id, accion: evento.accion },
      };

    case "cambio-resuelto":
      if (estado.fase !== "guardando") {
        return estado;
      }
      if (evento.resultado === "guardado") {
        return pedirOtraVez(estado);
      }
      return pedirOtraVez(estado, {
        mensaje: evento.resultado === "no-existe" ? MENSAJE_NO_EXISTE : MENSAJE_NO_GUARDADO,
      });

    case "libro-anadido":
      // While saving, the change's own answer asks for the data, and by then the new book is saved.
      if (estado.fase === "guardando") {
        return estado;
      }
      // Adding a book is an action of the reader: the message of a change not saved goes.
      return pedirOtraVez(estado, { mensaje: null });
  }
}
