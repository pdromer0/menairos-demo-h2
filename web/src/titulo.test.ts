import { describe, expect, test } from "vitest";
import { type EstadoTitulo, reducirTitulo, TITULO_BASE, tituloDe, tituloInicial } from "./titulo";

// hito-1.md §Estados del título, cell by cell. The titles are written out, not built with the code
// under test; the years are fixed.

const SIN_ANIO: EstadoTitulo = { anio: null, ultima: 1 };
const CON_ANIO: EstadoTitulo = { anio: 2025, ultima: 1 };

describe("el título de cada estado", () => {
  test("Sin año es «Mis lecturas»", () => {
    expect(tituloDe(SIN_ANIO)).toBe("Mis lecturas");
    expect(tituloDe(tituloInicial)).toBe("Mis lecturas");
    expect(TITULO_BASE).toBe("Mis lecturas");
  });

  test("Con año es «Mis lecturas · AAAA», con un punto medio entre espacios", () => {
    expect(tituloDe(CON_ANIO)).toBe("Mis lecturas · 2025");
    expect(tituloDe({ anio: 2026, ultima: 7 })).toBe("Mis lecturas · 2026");
    expect(tituloDe(CON_ANIO)).toBe("Mis lecturas · 2025");
  });
});

describe("Sin año", () => {
  test("× Se pide el resumen: sigue «Mis lecturas»; sigue en Sin año", () => {
    const nuevo = reducirTitulo(SIN_ANIO, { tipo: "pide", solicitud: 2 });
    expect(nuevo.anio).toBeNull();
    expect(tituloDe(nuevo)).toBe("Mis lecturas");
  });

  test("× Llega la respuesta: pone «Mis lecturas · AAAA» con su anio; pasa a Con año", () => {
    const nuevo = reducirTitulo(SIN_ANIO, { tipo: "llega", solicitud: 1, anio: 2025 });
    expect(nuevo.anio).toBe(2025);
    expect(tituloDe(nuevo)).toBe("Mis lecturas · 2025");
  });

  test("× Falla la petición: sigue «Mis lecturas»; sigue en Sin año", () => {
    const nuevo = reducirTitulo(SIN_ANIO, { tipo: "falla", solicitud: 1 });
    expect(nuevo.anio).toBeNull();
    expect(tituloDe(nuevo)).toBe("Mis lecturas");
  });
});

describe("Con año", () => {
  test("× Se pide el resumen: conserva el título con el año; sigue en Con año", () => {
    const nuevo = reducirTitulo(CON_ANIO, { tipo: "pide", solicitud: 2 });
    expect(nuevo.anio).toBe(2025);
    expect(tituloDe(nuevo)).toBe("Mis lecturas · 2025");
  });

  test("× Llega la respuesta: pone el anio de esa respuesta; sigue en Con año", () => {
    const nuevo = reducirTitulo(CON_ANIO, { tipo: "llega", solicitud: 1, anio: 2026 });
    expect(nuevo.anio).toBe(2026);
    expect(tituloDe(nuevo)).toBe("Mis lecturas · 2026");
  });

  test("× Falla la petición: conserva el último año recibido; sigue en Con año", () => {
    const nuevo = reducirTitulo(CON_ANIO, { tipo: "falla", solicitud: 1 });
    expect(nuevo.anio).toBe(2025);
    expect(tituloDe(nuevo)).toBe("Mis lecturas · 2025");
  });
});

describe("la respuesta de una petición anterior", () => {
  test("se ignora, en Sin año y en Con año", () => {
    const pedida = (estado: EstadoTitulo) => reducirTitulo(estado, { tipo: "pide", solicitud: 2 });
    expect(reducirTitulo(pedida(SIN_ANIO), { tipo: "llega", solicitud: 1, anio: 2024 })).toEqual({
      anio: null,
      ultima: 2,
    });
    expect(reducirTitulo(pedida(CON_ANIO), { tipo: "llega", solicitud: 1, anio: 2024 })).toEqual({
      anio: 2025,
      ultima: 2,
    });
  });

  test("dos peticiones solapadas: responde primero la segunda y después la primera", () => {
    let estado = reducirTitulo(tituloInicial, { tipo: "pide", solicitud: 1 });
    estado = reducirTitulo(estado, { tipo: "pide", solicitud: 2 });
    estado = reducirTitulo(estado, { tipo: "llega", solicitud: 2, anio: 2026 });
    estado = reducirTitulo(estado, { tipo: "llega", solicitud: 1, anio: 2025 });
    expect(tituloDe(estado)).toBe("Mis lecturas · 2026");
  });
});
