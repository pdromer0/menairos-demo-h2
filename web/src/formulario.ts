import type { ResultadoAlta } from "./api";

// The form's state machine: hito-1.md §Añadir libros, «Estados del formulario», one function.
// `reducir` is pure. Sending is raising `envio`: the component posts it once per `envio` object, and
// an answer only counts while the form is in `enviando`.

export type Fase = "listo" | "enviando" | "con-error";
export type Campo = "titulo" | "autor";

export const FALTA_TITULO = "Escribe el título";
export const FALTA_AUTOR = "Escribe el autor";
export const MENSAJE_NO_ANADIDO = "No se pudo añadir el libro. Inténtalo de nuevo";

export interface Envio {
  titulo: string;
  autor: string;
}

export interface Formulario {
  fase: Fase;
  /** What is in the fields. */
  titulo: string;
  autor: string;
  /** The fields that were empty at the last «Añadir»: their message is shown next to them. */
  faltan: Record<Campo, boolean>;
  /** The API's message (422) or the plain one (any other failure); shown with the form. */
  error: string | null;
  /** What is being sent; set only in `enviando`. */
  envio: Envio | null;
  /** How many times the focus has to go to «Título» (once per created book). */
  foco: number;
}

export type Evento =
  | { tipo: "escribir"; campo: Campo; valor: string }
  | { tipo: "enviar" }
  | { tipo: "respuesta"; resultado: ResultadoAlta };

const NADA_FALTA: Record<Campo, boolean> = { titulo: false, autor: false };

export const formularioInicial: Formulario = {
  fase: "listo",
  titulo: "",
  autor: "",
  faltan: NADA_FALTA,
  error: null,
  envio: null,
  foco: 0,
};

/** A field is empty when it has nothing, or only spaces. */
export function estaVacio(texto: string): boolean {
  return texto.trim() === "";
}

/** True when the fields and the button do nothing: while sending. */
export function estaEnviando(formulario: Formulario): boolean {
  return formulario.fase === "enviando";
}

export function reducir(formulario: Formulario, evento: Evento): Formulario {
  switch (evento.tipo) {
    case "escribir":
      // The fields are read-only while sending, so what is typed cannot be lost with the 201.
      if (formulario.fase === "enviando") {
        return formulario;
      }
      return { ...formulario, [evento.campo]: evento.valor };

    case "enviar": {
      // «Añadir» is off while sending: the second click or Intro does nothing.
      if (formulario.fase === "enviando") {
        return formulario;
      }
      const faltan = { titulo: estaVacio(formulario.titulo), autor: estaVacio(formulario.autor) };
      if (faltan.titulo || faltan.autor) {
        return { ...formulario, fase: "con-error", faltan, error: null, envio: null };
      }
      return {
        ...formulario,
        fase: "enviando",
        faltan: NADA_FALTA,
        error: null,
        envio: { titulo: formulario.titulo, autor: formulario.autor },
      };
    }

    case "respuesta": {
      if (formulario.fase !== "enviando") {
        return formulario;
      }
      const { resultado } = evento;
      if (resultado.tipo === "creado") {
        return { ...formularioInicial, foco: formulario.foco + 1 };
      }
      return {
        ...formulario,
        fase: "con-error",
        error: resultado.tipo === "rechazado" ? resultado.mensaje : MENSAJE_NO_ANADIDO,
        envio: null,
      };
    }
  }
}
