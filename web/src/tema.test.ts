import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";

// diseno.md §Aspecto: contrast of at least 4.5:1 for text, and a focus that is always seen.
// The colours are the variables of :root in app.css; the rest of the file may only use them.
const CSS = readFileSync(join(import.meta.dirname, "app.css"), "utf8");

function variables(): Record<string, string> {
  const raiz = /:root\s*\{([^}]*)\}/.exec(CSS);
  expect(raiz).not.toBeNull();
  const colores: Record<string, string> = {};
  for (const [, nombre, valor] of (raiz?.[1] ?? "").matchAll(
    /--([a-z-]+):\s*(#[0-9a-f]{6})\s*;/g,
  )) {
    colores[nombre as string] = valor as string;
  }
  return colores;
}

function luminancia(color: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const canal = Number.parseInt(color.slice(i, i + 2), 16) / 255;
    return canal <= 0.03928 ? canal / 12.92 : ((canal + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r as number) + 0.7152 * (g as number) + 0.0722 * (b as number);
}

function contraste(a: string, b: string): number {
  const [claro, oscuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((claro as number) + 0.05) / ((oscuro as number) + 0.05);
}

const COLORES = variables();

function color(nombre: string): string {
  const valor = COLORES[nombre];
  if (valor === undefined) {
    throw new Error(`app.css no define --${nombre}`);
  }
  return valor;
}

test("el contraste se calcula bien: negro sobre blanco es 21:1 y gris sobre gris, 1:1", () => {
  expect(contraste("#000000", "#ffffff")).toBeCloseTo(21, 5);
  expect(contraste("#777777", "#777777")).toBeCloseTo(1, 5);
});

test.each([
  ["texto", "fondo"],
  ["texto-suave", "fondo"],
  ["sobre-acento", "acento"],
  ["error", "fondo"],
  ["desactivado-texto", "desactivado-fondo"],
])("el texto «%s» sobre «%s» tiene un contraste de al menos 4.5:1", (texto, fondo) => {
  expect(contraste(color(texto), color(fondo))).toBeGreaterThanOrEqual(4.5);
});

test.each([
  ["acento", "fondo"],
  ["borde", "fondo"],
])("«%s» sobre «%s» (foco y bordes) tiene un contraste de al menos 3:1", (a, b) => {
  expect(contraste(color(a), color(b))).toBeGreaterThanOrEqual(3);
});

test("fuera de :root no hay ningún color escrito a mano, solo variables", () => {
  const fuera = CSS.replace(/\/\*[\s\S]*?\*\//g, "").replace(/:root\s*\{[^}]*\}/, "");
  expect(fuera).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(|oklch\(|color-mix\(/);
  for (const [, valor] of fuera.matchAll(
    /(?:^|[\s;{])(?:color|background|border-color)\s*:\s*([^;}]+)/g,
  )) {
    expect(valor?.trim()).toMatch(/^var\(--[a-z-]+\)$/);
  }
});

test("el foco se ve: hay un contorno de 2 px o más y nunca se quita", () => {
  expect(CSS).not.toMatch(/outline\s*:\s*(none|0)\b/);
  expect(CSS).not.toMatch(/outline-style\s*:\s*none/);
  const regla = /:focus-visible\s*\{([^}]*)\}/.exec(CSS);
  expect(regla).not.toBeNull();
  const ancho = /outline\s*:\s*(\d+)px\s+solid\s+var\(--acento\)/.exec(regla?.[1] ?? "");
  expect(Number(ancho?.[1])).toBeGreaterThanOrEqual(2);
});

test("la tipografía es la del sistema, sin fuentes descargadas", () => {
  expect(CSS).not.toMatch(/@font-face|@import|url\(/);
});
