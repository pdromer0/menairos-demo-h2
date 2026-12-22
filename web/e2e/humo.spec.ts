import { expect, test } from "@playwright/test";
import { captura } from "./captura";

// The API is replaced by fixed replies that follow diseno.md §API: this test checks the page, not
// the service. The data is made up.
const DUNE = { id: 1, titulo: "Dune", autor: "Frank Herbert", fecha_lectura: null };
const EMMA = { id: 2, titulo: "Emma", autor: "Jane Austen", fecha_lectura: "2026-03-05" };

test("se ve un pendiente, un leído y el recuento, y se marca el pendiente como leído", async ({
  page,
}) => {
  let marcado = false;
  const peticiones: string[] = [];

  // Routes added later win: anything the test did not plan for fails loudly instead of leaving.
  await page.route("**/api/**", (ruta) =>
    ruta.fulfill({ status: 500, json: { error: "sin plan" } }),
  );
  await page.route("**/api/libros", (ruta) =>
    ruta.fulfill({
      json: marcado
        ? { pendientes: [], leidos: [{ ...DUNE, fecha_lectura: "2026-12-22" }, EMMA] }
        : { pendientes: [DUNE], leidos: [EMMA] },
    }),
  );
  await page.route("**/api/resumen", (ruta) =>
    ruta.fulfill({ json: { anio: 2026, total: marcado ? 2 : 1 } }),
  );
  await page.route("**/api/libros/1/leido", (ruta) => {
    peticiones.push(ruta.request().method());
    marcado = true;
    return ruta.fulfill({ json: { ...DUNE, fecha_lectura: "2026-12-22" } });
  });

  await page.goto("/");
  await expect(page).toHaveTitle("Mis lecturas");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mis lecturas");
  await expect(page.getByText("Este año llevas 1 libro leído")).toBeVisible();
  const pendientes = page.getByRole("region", { name: "Pendientes" });
  const leidos = page.getByRole("region", { name: "Leídos" });
  await expect(pendientes.getByText("Dune")).toBeVisible();
  await expect(leidos.getByText("Emma")).toBeVisible();
  await expect(leidos.getByText("05/03/2026")).toBeVisible();
  await captura(page, "principal");

  // With the keyboard only: focus the button and press Enter.
  await pendientes.getByRole("button", { name: "Marcar como leído" }).focus();
  await page.keyboard.press("Enter");

  await expect(page.getByText("Este año llevas 2 libros leídos")).toBeVisible();
  await expect(leidos.getByText("Dune")).toBeVisible();
  await expect(leidos.getByText("22/12/2026")).toBeVisible();
  await expect(pendientes.getByText("Ninguno todavía")).toBeVisible();
  // The focus is not lost: it is on the moved book's button, so the keyboard goes on from there.
  await expect(leidos.locator('button[data-libro="1"]')).toBeFocused();
  expect(peticiones).toEqual(["POST"]);
  await captura(page, "marcado");
});
