import { describe, expect, test } from "vitest";
import type { ResultadoAlta } from "./api";
import {
  estaEnviando,
  estaVacio,
  type Fase,
  type Formulario,
  formularioInicial,
  MENSAJE_NO_ANADIDO,
  reducir,
} from "./formulario";

const NADA = { titulo: false, autor: false };
const RELLENO = { titulo: "Dune", autor: "Frank Herbert" };
const FOCO = 2;

function estado(fase: Fase, cambios: Partial<Formulario> = {}): Formulario {
  return { ...formularioInicial, ...RELLENO, fase, foco: FOCO, ...cambios };
}

const ENVIO = { titulo: "Dune", autor: "Frank Herbert" };
const RECHAZO: ResultadoAlta = { tipo: "rechazado", mensaje: "El autor pasa de 200 caracteres" };
const FALLO: ResultadoAlta = { tipo: "fallo" };

interface Celda {
  nombre: string;
  antes: Formulario;
  evento: Parameters<typeof reducir>[1];
  /** `null` is «Se ignora» (the very same state); otherwise, the whole new state. */
  despues: Formulario | null;
}

// One row per cell of the table «Estados del formulario» in hito-1.md §Añadir libros: three states
// by five columns, each new state written out by hand from the table.
const CELDAS: Celda[] = [
  // Listo
  {
    nombre: "Listo × «Añadir» con los dos campos rellenos",
    antes: estado("listo"),
    evento: { tipo: "enviar" },
    despues: estado("enviando", { envio: ENVIO }),
  },
  {
    nombre: "Listo × «Añadir» con algún campo vacío",
    antes: estado("listo", { titulo: "   " }),
    evento: { tipo: "enviar" },
    despues: estado("con-error", { titulo: "   ", faltan: { titulo: true, autor: false } }),
  },
  {
    nombre: "Listo × 201",
    antes: estado("listo"),
    evento: { tipo: "respuesta", resultado: { tipo: "creado" } },
    despues: null,
  },
  {
    nombre: "Listo × 422",
    antes: estado("listo"),
    evento: { tipo: "respuesta", resultado: RECHAZO },
    despues: null,
  },
  {
    nombre: "Listo × falla el envío",
    antes: estado("listo"),
    evento: { tipo: "respuesta", resultado: FALLO },
    despues: null,
  },
  // Enviando
  {
    nombre: "Enviando × «Añadir» con los dos campos rellenos",
    antes: estado("enviando", { envio: ENVIO }),
    evento: { tipo: "enviar" },
    despues: null,
  },
  {
    nombre: "Enviando × «Añadir» con algún campo vacío",
    antes: estado("enviando", { titulo: "", envio: ENVIO }),
    evento: { tipo: "enviar" },
    despues: null,
  },
  {
    nombre: "Enviando × 201",
    antes: estado("enviando", { envio: ENVIO }),
    evento: { tipo: "respuesta", resultado: { tipo: "creado" } },
    despues: {
      fase: "listo",
      titulo: "",
      autor: "",
      faltan: NADA,
      error: null,
      envio: null,
      foco: FOCO + 1,
    },
  },
  {
    nombre: "Enviando × 422",
    antes: estado("enviando", { envio: ENVIO }),
    evento: { tipo: "respuesta", resultado: RECHAZO },
    despues: estado("con-error", { error: "El autor pasa de 200 caracteres" }),
  },
  {
    nombre: "Enviando × falla el envío",
    antes: estado("enviando", { envio: ENVIO }),
    evento: { tipo: "respuesta", resultado: FALLO },
    despues: estado("con-error", { error: "No se pudo añadir el libro. Inténtalo de nuevo" }),
  },
  // Con error
  {
    nombre: "Con error × «Añadir» con los dos campos rellenos",
    antes: estado("con-error", { error: "El autor pasa de 200 caracteres" }),
    evento: { tipo: "enviar" },
    despues: estado("enviando", { envio: ENVIO }),
  },
  {
    nombre: "Con error × «Añadir» con algún campo vacío",
    antes: estado("con-error", { titulo: "", faltan: { titulo: true, autor: false } }),
    evento: { tipo: "enviar" },
    despues: estado("con-error", { titulo: "", faltan: { titulo: true, autor: false } }),
  },
  {
    nombre: "Con error × 201",
    antes: estado("con-error", { error: "El autor pasa de 200 caracteres" }),
    evento: { tipo: "respuesta", resultado: { tipo: "creado" } },
    despues: null,
  },
  {
    nombre: "Con error × 422",
    antes: estado("con-error", { error: "El autor pasa de 200 caracteres" }),
    evento: { tipo: "respuesta", resultado: RECHAZO },
    despues: null,
  },
  {
    nombre: "Con error × falla el envío",
    antes: estado("con-error", { error: "El autor pasa de 200 caracteres" }),
    evento: { tipo: "respuesta", resultado: FALLO },
    despues: null,
  },
];

test.each(CELDAS)("$nombre", ({ antes, evento, despues }) => {
  const resultado = reducir(antes, evento);
  if (despues === null) {
    expect(resultado).toBe(antes);
  } else {
    expect(resultado).toEqual(despues);
  }
});

test("la tabla tiene sus quince celdas: tres estados por cinco columnas", () => {
  expect(new Set(CELDAS.map((celda) => celda.nombre)).size).toBe(15);
  for (const fila of ["Listo", "Enviando", "Con error"]) {
    expect(CELDAS.filter((celda) => celda.nombre.startsWith(`${fila} ×`))).toHaveLength(5);
  }
});

describe("lo que la tabla da por hecho", () => {
  test("empieza en Listo, con los campos vacíos y sin mensajes", () => {
    expect(formularioInicial).toEqual({
      fase: "listo",
      titulo: "",
      autor: "",
      faltan: NADA,
      error: null,
      envio: null,
      foco: 0,
    });
  });

  test.each([
    ["", true],
    ["   ", true],
    ["\t\n ", true],
    ["a", false],
    [" a ", false],
  ])("«%s» %s vacío", (texto, vacio) => {
    expect(estaVacio(texto)).toBe(vacio);
  });

  test("con los dos campos vacíos faltan los dos", () => {
    const despues = reducir(estado("listo", { titulo: " ", autor: "" }), { tipo: "enviar" });
    expect(despues.fase).toBe("con-error");
    expect(despues.faltan).toEqual({ titulo: true, autor: true });
    expect(despues.envio).toBeNull();
  });

  test("con solo el autor vacío falta solo el autor", () => {
    const despues = reducir(estado("listo", { autor: "  " }), { tipo: "enviar" });
    expect(despues.faltan).toEqual({ titulo: false, autor: true });
  });

  test("el título solo con espacios no se envía, aunque el autor esté escrito", () => {
    const despues = reducir(estado("listo", { titulo: "   " }), { tipo: "enviar" });
    expect(despues.envio).toBeNull();
  });

  test("lo que se envía es lo escrito, sin recortar: la API valida", () => {
    const despues = reducir(estado("listo", { titulo: " Dune ", autor: " Frank " }), {
      tipo: "enviar",
    });
    expect(despues.envio).toEqual({ titulo: " Dune ", autor: " Frank " });
  });

  test("en Con error, lo que faltaba cambia por lo que falta ahora", () => {
    const antes = estado("con-error", { autor: "", faltan: { titulo: true, autor: false } });
    const despues = reducir(antes, { tipo: "enviar" });
    expect(despues.faltan).toEqual({ titulo: false, autor: true });
  });

  test("al enviar se quitan los mensajes de antes", () => {
    const antes = estado("con-error", { error: "viejo", faltan: { titulo: true, autor: true } });
    const despues = reducir(antes, { tipo: "enviar" });
    expect(despues.error).toBeNull();
    expect(despues.faltan).toEqual(NADA);
  });

  test("al faltar un campo se quita el mensaje de la API de antes", () => {
    const antes = estado("con-error", { titulo: "", error: "El título no puede estar vacío" });
    expect(reducir(antes, { tipo: "enviar" }).error).toBeNull();
  });

  test("el mensaje de un fallo es el fijo de la especificación", () => {
    expect(MENSAJE_NO_ANADIDO).toBe("No se pudo añadir el libro. Inténtalo de nuevo");
  });

  test("tras un 422 o un fallo se conserva lo escrito, y se puede volver a enviar", () => {
    for (const resultado of [RECHAZO, FALLO]) {
      const error = reducir(estado("enviando", { envio: ENVIO }), { tipo: "respuesta", resultado });
      expect(error).toMatchObject({ fase: "con-error", ...RELLENO, envio: null, foco: FOCO });
      expect(reducir(error, { tipo: "enviar" }).fase).toBe("enviando");
    }
  });

  test("el foco sube solo con un 201", () => {
    const enviando = estado("enviando", { envio: ENVIO });
    expect(reducir(enviando, { tipo: "respuesta", resultado: { tipo: "creado" } }).foco).toBe(
      FOCO + 1,
    );
    expect(reducir(enviando, { tipo: "respuesta", resultado: RECHAZO }).foco).toBe(FOCO);
    expect(reducir(enviando, { tipo: "respuesta", resultado: FALLO }).foco).toBe(FOCO);
  });

  test("lo que se envía solo existe en Enviando", () => {
    const enviando = reducir(estado("listo"), { tipo: "enviar" });
    expect(enviando.envio).toEqual(ENVIO);
    for (const resultado of [{ tipo: "creado" }, RECHAZO, FALLO] as ResultadoAlta[]) {
      expect(reducir(enviando, { tipo: "respuesta", resultado }).envio).toBeNull();
    }
  });
});

describe("escribir", () => {
  test("cambia el campo, en Listo y en Con error", () => {
    for (const fase of ["listo", "con-error"] as const) {
      const despues = reducir(estado(fase), { tipo: "escribir", campo: "titulo", valor: "Emma" });
      expect(despues).toEqual({ ...estado(fase), titulo: "Emma" });
    }
  });

  test("en Con error no quita los mensajes: eso lo hace «Añadir»", () => {
    const antes = estado("con-error", { titulo: "", faltan: { titulo: true, autor: false } });
    const despues = reducir(antes, { tipo: "escribir", campo: "titulo", valor: "D" });
    expect(despues.faltan).toEqual({ titulo: true, autor: false });
  });

  test("en Enviando se ignora, para no perder lo escrito cuando llegue el 201", () => {
    const antes = estado("enviando", { envio: ENVIO });
    expect(reducir(antes, { tipo: "escribir", campo: "autor", valor: "otro" })).toBe(antes);
  });

  test("solo en Enviando está enviando", () => {
    expect(estaEnviando(estado("enviando", { envio: ENVIO }))).toBe(true);
    expect(estaEnviando(estado("listo"))).toBe(false);
    expect(estaEnviando(estado("con-error"))).toBe(false);
  });
});
