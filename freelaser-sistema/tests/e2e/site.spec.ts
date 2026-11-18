import { expect, test } from "@playwright/test";
import { skipPopup } from "./helpers";

test.beforeEach(async ({ page }) => skipPopup(page));

test("home carrega com hero, CTA e ícones flutuantes", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/Escolha ser Free/i);
  await expect(page.getByRole("link", { name: /Agendar avaliação grátis/i }).first()).toBeVisible();
  await expect(page.getByLabel("Conversar com a Freelaser no WhatsApp")).toBeVisible();
  await expect(page.getByLabel("Abrir o Instagram da Freelaser")).toBeVisible();
});

test("mapa do corpo: gênero filtra áreas e seleção destaca a região", async ({ page }) => {
  await page.goto("/servicos#mapa-do-corpo");
  await expect(page.getByRole("button", { name: "Seios", exact: true })).toBeVisible();
  await page.getByRole("radio", { name: "Homem" }).click();
  await expect(page.getByRole("button", { name: "Seios", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Virilha biquíni" }).click();
  await expect(page.locator("[aria-live=polite]")).toHaveText(/Virilha biquíni/);
  await expect(page.locator('[data-region="f-bikini-l"].on')).toHaveCount(1);
  await page.getByRole("button", { name: "Costas", exact: true }).click();
  await expect(page.locator('[data-region="b-back"].on')).toHaveCount(1);
});

test("fale conosco abre o WhatsApp com a mensagem preenchida", async ({ page, context }) => {
  await page.goto("/contato");
  await page.getByLabel("Nome").fill("Maria Teste");
  await page.getByLabel("Telefone").fill("71999990000");
  await page.getByLabel("Assunto").fill("Quero saber de pacotes");
  const popupPromise = context.waitForEvent("page");
  await page.getByRole("button", { name: /Enviar pelo WhatsApp/ }).click();
  const wa = await popupPromise;
  expect(decodeURIComponent(wa.url()).replace(/\+/g, " ")).toContain("Maria Teste");
});

test("loja exige login (proteção no servidor)", async ({ page }) => {
  await page.goto("/loja");
  await expect(page).toHaveURL(/\/entrar\?next=%2Floja/);
  await expect(page.getByRole("heading", { name: /loja é exclusiva/i })).toBeVisible();
});

test("SEO: sitemap, robots e dados estruturados", async ({ page, request }) => {
  expect((await request.get("/sitemap.xml")).ok()).toBeTruthy();
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /admin");
  await page.goto("/");
  const ld = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(ld!)).toHaveLength(3);
});
