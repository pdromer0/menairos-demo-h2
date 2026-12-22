import { expect, test } from "vitest";
import { esFechaIso, fechaLegible, textoRecuento } from "./formato";

test("la fecha se escribe como DD/MM/AAAA", () => {
  expect(fechaLegible("2026-03-05")).toBe("05/03/2026");
  expect(fechaLegible("2026-12-31")).toBe("31/12/2026");
  expect(fechaLegible("2024-02-29")).toBe("29/02/2024");
});

test.each(["0099-12-31", "0050-01-01", "0000-01-01"])(
  "%s se acepta: los años menores de 100 no se leen como 19xx",
  (valor) => {
    expect(esFechaIso(valor)).toBe(true);
  },
);

test.each([
  "2026-3-5",
  "2026-13-01",
  "2026-02-31",
  "2025-02-29",
  "05/03/2026",
  "2026-03-05T10:00:00",
  "",
  null,
  20260305,
])("%j no es una fecha AAAA-MM-DD", (valor) => {
  expect(esFechaIso(valor)).toBe(false);
});

test("fechaLegible rechaza lo que no es una fecha", () => {
  expect(() => fechaLegible("ayer")).toThrow(RangeError);
});

test.each([
  [0, "Este año llevas 0 libros leídos"],
  [1, "Este año llevas 1 libro leído"],
  [2, "Este año llevas 2 libros leídos"],
  [11, "Este año llevas 11 libros leídos"],
])("el recuento %i dice «%s»", (total, texto) => {
  expect(textoRecuento(total)).toBe(texto);
});
