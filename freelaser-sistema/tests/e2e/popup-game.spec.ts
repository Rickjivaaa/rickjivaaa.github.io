import { expect, test } from "@playwright/test";
import { syntheticCpf } from "./helpers";

// Fluxo central da promoção: cadastro dentro do pop-up → jogo, sem recarregar a página.
// Usa um CPF sintético gerado no teste (dígitos verificadores válidos, nenhum dado real).
test("pop-up: cadastro, raspadinha e bloqueio da segunda jogada", async ({ page, browser }) => {
  const cpf = syntheticCpf();
  const email = `e2e-${Date.now()}@test.invalid`;
  await page.goto("/");
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible({ timeout: 20_000 }); // aparece após N segundos (padrão 8)

  await dialog.getByRole("button", { name: "Quero jogar!" }).click();
  await dialog.getByLabel("Nome completo").fill("Pessoa Teste E2E");
  await dialog.getByLabel("E-mail", { exact: true }).fill(email);
  await dialog.getByLabel("CPF").fill(cpf);
  await dialog.getByLabel("Celular").fill("71977776666");
  await dialog.getByRole("radio", { name: "Mulher" }).check();
  await dialog.getByLabel("Senha", { exact: true }).fill("SenhaTeste123");
  await dialog.getByRole("checkbox", { name: /Li e aceito/ }).check();
  const urlBefore = page.url();
  await dialog.getByRole("button", { name: /Criar conta e jogar/ }).click();

  await expect(dialog.getByRole("heading", { name: "Raspe e ganhe!" })).toBeVisible();
  expect(page.url()).toBe(urlBefore); // sem redirecionar
  await dialog.getByRole("button", { name: "Revelar sem raspar" }).click();
  await expect(dialog.getByRole("heading", { name: /Você ganhou!|Quase!/ })).toBeVisible();

  // Esc fecha e não reaparece
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  await page.reload();
  await page.waitForTimeout(10_000);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // Mesmo CPF em outra conta: bloqueado no cadastro
  const ctx2 = await browser.newContext();
  const p2 = await ctx2.newPage();
  await p2.goto("/cadastro");
  await p2.getByLabel("Nome completo").fill("Outra Pessoa");
  await p2.getByLabel("E-mail", { exact: true }).fill(`2-${email}`);
  await p2.getByLabel("CPF").fill(cpf);
  await p2.getByLabel("Celular").fill("71977776665");
  await p2.getByRole("radio", { name: "Homem" }).check();
  await p2.getByLabel("Senha", { exact: true }).fill("SenhaTeste123");
  await p2.getByRole("checkbox", { name: /Li e aceito/ }).check();
  await p2.getByRole("button", { name: "Criar minha conta" }).click();
  await expect(p2.getByRole("alert").filter({ hasText: /CPF já está cadastrado/ })).toBeVisible();
  await ctx2.close();
});
