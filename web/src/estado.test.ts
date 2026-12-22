import { describe, expect, test } from "vitest";
import type { Datos } from "./api";
import {
  type Estado,
  type Evento,
  estadoInicial,
  type Fase,
  MENSAJE_NO_EXISTE,
  MENSAJE_NO_GUARDADO,
  puedeCambiar,
  reducir,
} from "./estado";
import { libro } from "./fetch-falso";

const CON_LIBROS: Datos = {
  pendientes: [libro(1, "Dune", "Frank Herbert")],
  leidos: [libro(2, "Emma", "Jane Austen", "2026-03-05")],
  resumen: { anio: 2026, total: 1 },
};
const SIN_LIBROS: Datos = { pendientes: [], leidos: [], resumen: { anio: 2026, total: 0 } };

const SOLICITUD = 3;

// One state per row of the table in hito-1.md §Estados de la página.
const ESTADOS: Record<Fase, Estado> = {
  cargando: { fase: "cargando", solicitud: SOLICITUD, datos: null, mensaje: null, cambio: null },
  vacia: { fase: "vacia", solicitud: SOLICITUD, datos: SIN_LIBROS, mensaje: null, cambio: null },
  "con-datos": {
    fase: "con-datos",
    solicitud: SOLICITUD,
    datos: CON_LIBROS,
    mensaje: null,
    cambio: null,
  },
  guardando: {
    fase: "guardando",
    solicitud: SOLICITUD,
    datos: CON_LIBROS,
    mensaje: null,
    cambio: { id: 1, accion: "leido" },
  },
  "con-error": {
    fase: "con-error",
    solicitud: SOLICITUD,
    datos: null,
    mensaje: null,
    cambio: null,
  },
};

// One event per column of that table, except «Se añade un libro», which is T-03's.
const EVENTOS: Record<string, Evento> = {
  "llegan los datos, con algún libro": { tipo: "datos", solicitud: SOLICITUD, datos: CON_LIBROS },
  "llegan los datos, sin ningún libro": { tipo: "datos", solicitud: SOLICITUD, datos: SIN_LIBROS },
  "falla la carga": { tipo: "fallo-carga", solicitud: SOLICITUD },
  "se pulsa «Reintentar»": { tipo: "reintentar" },
  "se pulsa «Marcar como leído» o «Devolver a pendiente»": {
    tipo: "cambiar",
    id: 2,
    accion: "pendiente",
  },
  "el cambio se guarda (200)": { tipo: "cambio-resuelto", resultado: "guardado" },
  "el cambio no se guarda (404)": { tipo: "cambio-resuelto", resultado: "no-existe" },
  "el cambio no se guarda (otro fallo)": { tipo: "cambio-resuelto", resultado: "fallo" },
};

/** What the table says: `null` is «Se ignora» (the very same state), otherwise the new state. */
type Esperado = null | Partial<Estado>;

const TABLA: Record<Fase, Record<string, Esperado>> = {
  cargando: {
    "llegan los datos, con algún libro": { fase: "con-datos", datos: CON_LIBROS },
    "llegan los datos, sin ningún libro": { fase: "vacia", datos: SIN_LIBROS },
    "falla la carga": { fase: "con-error", datos: null },
    "se pulsa «Reintentar»": null,
    "se pulsa «Marcar como leído» o «Devolver a pendiente»": null,
    "el cambio se guarda (200)": null,
    "el cambio no se guarda (404)": null,
    "el cambio no se guarda (otro fallo)": null,
  },
  vacia: {
    "llegan los datos, con algún libro": null,
    "llegan los datos, sin ningún libro": null,
    "falla la carga": null,
    "se pulsa «Reintentar»": null,
    "se pulsa «Marcar como leído» o «Devolver a pendiente»": null,
    "el cambio se guarda (200)": null,
    "el cambio no se guarda (404)": null,
    "el cambio no se guarda (otro fallo)": null,
  },
  "con-datos": {
    "llegan los datos, con algún libro": null,
    "llegan los datos, sin ningún libro": null,
    "falla la carga": null,
    "se pulsa «Reintentar»": null,
    "se pulsa «Marcar como leído» o «Devolver a pendiente»": {
      fase: "guardando",
      cambio: { id: 2, accion: "pendiente" },
    },
    "el cambio se guarda (200)": null,
    "el cambio no se guarda (404)": null,
    "el cambio no se guarda (otro fallo)": null,
  },
  guardando: {
    "llegan los datos, con algún libro": null,
    "llegan los datos, sin ningún libro": null,
    "falla la carga": null,
    "se pulsa «Reintentar»": null,
    "se pulsa «Marcar como leído» o «Devolver a pendiente»": null,
    "el cambio se guarda (200)": { fase: "cargando", solicitud: SOLICITUD + 1, mensaje: null },
    "el cambio no se guarda (404)": {
      fase: "cargando",
      solicitud: SOLICITUD + 1,
      mensaje: "Ese libro ya no existe",
    },
    "el cambio no se guarda (otro fallo)": {
      fase: "cargando",
      solicitud: SOLICITUD + 1,
      mensaje: "No se pudo guardar el cambio. Inténtalo de nuevo",
    },
  },
  "con-error": {
    "llegan los datos, con algún libro": null,
    "llegan los datos, sin ningún libro": null,
    "falla la carga": null,
    "se pulsa «Reintentar»": { fase: "cargando", solicitud: SOLICITUD + 1, mensaje: null },
    "se pulsa «Marcar como leído» o «Devolver a pendiente»": null,
    "el cambio se guarda (200)": null,
    "el cambio no se guarda (404)": null,
    "el cambio no se guarda (otro fallo)": null,
  },
};

describe.each(Object.keys(ESTADOS) as Fase[])("estado %s", (fase) => {
  test.each(Object.keys(EVENTOS))("%s", (nombre) => {
    const antes = ESTADOS[fase];
    const evento = EVENTOS[nombre];
    const esperado = TABLA[fase][nombre];
    if (evento === undefined || esperado === undefined) {
      throw new Error(`falta la celda ${fase} / ${nombre}`);
    }
    const despues = reducir(antes, evento);
    if (esperado === null) {
      expect(despues).toBe(antes);
    } else {
      expect(despues).toEqual({ ...antes, cambio: null, ...esperado });
    }
  });
});

test("la tabla cubre las cinco filas y las ocho columnas", () => {
  expect(Object.keys(TABLA).sort()).toEqual(Object.keys(ESTADOS).sort());
  for (const fila of Object.values(TABLA)) {
    expect(Object.keys(fila).sort()).toEqual(Object.keys(EVENTOS).sort());
  }
});

test("la página empieza en Cargando, sin datos y con la primera solicitud", () => {
  expect(estadoInicial).toEqual({
    fase: "cargando",
    solicitud: 1,
    datos: null,
    mensaje: null,
    cambio: null,
  });
});

describe("la respuesta de una petición anterior se ignora", () => {
  test("datos de una solicitud vieja", () => {
    const antes = ESTADOS.cargando;
    expect(reducir(antes, { tipo: "datos", solicitud: SOLICITUD - 1, datos: CON_LIBROS })).toBe(
      antes,
    );
  });

  test("fallo de una solicitud vieja", () => {
    const antes = ESTADOS.cargando;
    expect(reducir(antes, { tipo: "fallo-carga", solicitud: SOLICITUD - 1 })).toBe(antes);
  });

  test("tras pedir otra vez, la solicitud anterior ya no vale", () => {
    const guardando = ESTADOS.guardando;
    const cargando = reducir(guardando, { tipo: "cambio-resuelto", resultado: "guardado" });
    expect(cargando.solicitud).toBe(SOLICITUD + 1);
    const vieja = reducir(cargando, { tipo: "datos", solicitud: SOLICITUD, datos: SIN_LIBROS });
    expect(vieja).toBe(cargando);
  });
});

describe("Cargando tras haber mostrado datos", () => {
  test("al guardar sigue con los datos anteriores", () => {
    const cargando = reducir(ESTADOS.guardando, { tipo: "cambio-resuelto", resultado: "guardado" });
    expect(cargando.datos).toBe(CON_LIBROS);
    expect(cargando.cambio).toBeNull();
  });

  test("si falla la carga, la página ya no enseña esos datos", () => {
    const cargando = reducir(ESTADOS.guardando, { tipo: "cambio-resuelto", resultado: "guardado" });
    const error = reducir(cargando, { tipo: "fallo-carga", solicitud: cargando.solicitud });
    expect(error.fase).toBe("con-error");
    expect(error.datos).toBeNull();
  });

  test("«Reintentar» empieza sin datos: vuelve a «Cargando…»", () => {
    const error = ESTADOS["con-error"];
    expect(reducir(error, { tipo: "reintentar" }).datos).toBeNull();
  });
});

describe("el mensaje de un cambio que no se guardó", () => {
  const conMensaje = (resultado: "no-existe" | "fallo") =>
    reducir(ESTADOS.guardando, { tipo: "cambio-resuelto", resultado });

  test("los dos mensajes son los de la especificación", () => {
    expect(conMensaje("no-existe").mensaje).toBe(MENSAJE_NO_EXISTE);
    expect(conMensaje("fallo").mensaje).toBe(MENSAJE_NO_GUARDADO);
    expect(MENSAJE_NO_EXISTE).toBe("Ese libro ya no existe");
    expect(MENSAJE_NO_GUARDADO).toBe("No se pudo guardar el cambio. Inténtalo de nuevo");
  });

  test.each([
    ["Con datos", { tipo: "datos", datos: CON_LIBROS }, "con-datos"],
    ["Vacía", { tipo: "datos", datos: SIN_LIBROS }, "vacia"],
    ["Con error", { tipo: "fallo-carga" }, "con-error"],
  ] as const)("sigue a la vista al pasar a %s", (_nombre, parcial, fase) => {
    const cargando = conMensaje("fallo");
    const evento = { ...parcial, solicitud: cargando.solicitud } as Evento;
    const despues = reducir(cargando, evento);
    expect(despues.fase).toBe(fase);
    expect(despues.mensaje).toBe(MENSAJE_NO_GUARDADO);
  });

  test("se quita con la siguiente acción del lector: «Reintentar»", () => {
    const error: Estado = { ...ESTADOS["con-error"], mensaje: MENSAJE_NO_EXISTE };
    expect(reducir(error, { tipo: "reintentar" }).mensaje).toBeNull();
  });

  test("se quita con la siguiente acción del lector: marcar o devolver", () => {
    const datos: Estado = { ...ESTADOS["con-datos"], mensaje: MENSAJE_NO_EXISTE };
    expect(reducir(datos, { tipo: "cambiar", id: 1, accion: "leido" }).mensaje).toBeNull();
  });

  test("una pulsación que se ignora no lo quita", () => {
    const cargando: Estado = { ...ESTADOS.cargando, mensaje: MENSAJE_NO_EXISTE };
    expect(reducir(cargando, { tipo: "cambiar", id: 1, accion: "leido" })).toBe(cargando);
    expect(reducir(cargando, { tipo: "reintentar" })).toBe(cargando);
  });
});

test("los botones de las listas solo valen en Con datos", () => {
  const fases = Object.keys(ESTADOS) as Fase[];
  expect(fases.filter((fase) => puedeCambiar(ESTADOS[fase]))).toEqual(["con-datos"]);
});

test("el cambio en vuelo solo existe en Guardando", () => {
  const guardando = reducir(ESTADOS["con-datos"], { tipo: "cambiar", id: 1, accion: "leido" });
  expect(guardando.cambio).toEqual({ id: 1, accion: "leido" });
  const despues = reducir(guardando, { tipo: "cambio-resuelto", resultado: "fallo" });
  expect(despues.cambio).toBeNull();
});
