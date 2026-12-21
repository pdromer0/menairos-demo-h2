import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import Home from "./home";

afterEach(cleanup);

test("monta un componente de React sobre jsdom", () => {
  render(<Home />);
  expect(screen.getByRole("heading").textContent).toBe("Hola, web");
});
