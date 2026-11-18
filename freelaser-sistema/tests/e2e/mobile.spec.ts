import { expect, test } from "@playwright/test";
import { skipPopup } from "./helpers";

test.beforeEach(async ({ page }) => skipPopup(page));

test("mobile: menu abre e não há rolagem horizontal", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menu" }).click();
  await expect(page.getByRole("navigation", { name: "Menu mobile" })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test("mobile: ilustração do mapa fica fixa no topo enquanto a lista rola", async ({ page }) => {
  await page.goto("/servicos#mapa-do-corpo");
  const fig = page.locator("#mapa-do-corpo .sticky").first();
  await expect(fig).toBeVisible();
  expect(await fig.evaluate((el) => getComputedStyle(el).position)).toBe("sticky");
});
