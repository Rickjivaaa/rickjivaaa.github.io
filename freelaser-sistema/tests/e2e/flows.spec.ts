import { expect, test } from "@playwright/test";
import { ADMIN, CUSTOMER, login, skipPopup } from "./helpers";

test.beforeEach(async ({ page }) => skipPopup(page));

test("visitante precisa entrar para agendar", async ({ page }) => {
  await page.goto("/avaliacao");
  await expect(page.getByRole("heading", { name: "Entre para agendar" })).toBeVisible();
});

test("compra completa com pagamento simulado (retirada na unidade)", async ({ page }) => {
  test.skip(!!process.env.MP_ACCESS_TOKEN, "com Mercado Pago real configurado o pagamento é externo");
  await login(page, CUSTOMER, "/loja");
  await page.goto("/loja/produto/exemplo-pacote-axilas");
  await page.getByRole("button", { name: /Adicionar ao carrinho/ }).click();
  await expect(page.getByRole("status")).toContainText("Adicionado");
  await page.goto("/carrinho");
  await page.getByRole("link", { name: "Finalizar compra" }).click();
  await expect(page.getByRole("heading", { name: /Entrega/ })).toHaveCount(0); // pacote não tem entrega
  await page.getByRole("button", { name: /Ir para o pagamento/ }).click();
  await page.waitForURL(/\/simular$/);
  await page.getByRole("button", { name: "Simular Pix aprovado" }).click();
  await expect(page.getByText("Pago").first()).toBeVisible();
  // pacote pago: botão para agendar direto do pedido, usando 1 crédito
  await page.getByRole("link", { name: /Agendar minhas sessões/ }).click();
  await page.getByRole("button", { name: /Salvador Shopping/ }).click();
  // o gênero salvo no perfil pula o passo "Para quem"; sem ele, o passo aparece
  const gender = page.getByRole("button", { name: "Mulher" });
  if (await gender.count()) await gender.click();
  await page.locator("button[aria-label]:not([disabled])").filter({ hasNotText: "fechado" }).nth(2).click();
  await page.getByRole("button", { name: /^\d\d:\d\d$/ }).first().click();
  await expect(page.getByText(/usa 1 sessão do seu pacote/)).toBeVisible();
  await page.getByRole("button", { name: /Confirmar agendamento/ }).click();
  await expect(page.getByRole("heading", { name: "Agendado!" })).toBeVisible();
});

test("painel admin: acesso restrito e edição com 'Salvo!'", async ({ page }) => {
  await login(page, CUSTOMER, "/conta");
  await page.goto("/admin");
  await expect(page).not.toHaveURL(/\/admin/); // cliente comum não entra

  await page.context().clearCookies();
  await login(page, ADMIN, "/admin");
  await expect(page.getByRole("heading", { name: "Visão geral" })).toBeVisible();
  await page.goto("/admin/popup");
  await page.getByLabel("Segundos até aparecer").fill("8");
  await page.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status")).toHaveText("Salvo!");
});
