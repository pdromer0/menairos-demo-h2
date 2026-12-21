import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, expectTypeOf, test } from "vitest";
import type { Route } from "./+types/home";
import Home from "./home";

afterEach(cleanup);

test("monta un componente de React sobre jsdom", () => {
  render(<Home />);
  expect(screen.getByRole("heading").textContent).toBe("Hola, web");
});

// Checked by `npm run typecheck`, not at run time: it fails without the generated route types.
test("la ruta tiene sus tipos generados", () => {
  expectTypeOf<Route.ComponentProps>().toHaveProperty("loaderData");
});
