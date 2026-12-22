import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, expectTypeOf, test, vi } from "vitest";
import { fetchPendiente } from "../fetch-falso";
import type { Route } from "./+types/home";
import Home, { meta } from "./home";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test("la página principal es la de «Mis lecturas»", () => {
  fetchPendiente();
  render(<Home />);
  expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Mis lecturas");
});

test("el <title> de la página principal es «Mis lecturas»", () => {
  expect(meta()).toEqual([{ title: "Mis lecturas" }]);
});

// Checked by `npm run typecheck`, not at run time: it fails without the generated route types.
test("la ruta tiene sus tipos generados", () => {
  expectTypeOf<Route.ComponentProps>().toHaveProperty("loaderData");
});
