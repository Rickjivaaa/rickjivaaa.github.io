import type { Page } from "@playwright/test";

// Contas de demonstração criadas pelo seed (prisma/seed.ts).
export const ADMIN = { email: process.env.SEED_ADMIN_EMAIL || "admin@freelaser.local", password: process.env.SEED_ADMIN_PASSWORD || "TroqueEstaSenha!2026" };
export const CUSTOMER = { email: "cliente@freelaser.local", password: process.env.SEED_CUSTOMER_PASSWORD || "ClienteTeste!2026" };

/** Evita que o pop-up de boas-vindas atrapalhe os testes que não são dele. */
export async function skipPopup(page: Page) {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("fl_popup_seen", "1");
    } catch {}
  });
}

export async function login(page: Page, who: { email: string; password: string }, next = "/conta") {
  await page.goto(`/entrar?next=${encodeURIComponent(next)}`);
  await page.getByLabel("E-mail").fill(who.email);
  await page.getByLabel("Senha").fill(who.password);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/entrar"));
}

/** CPF sintético válido (dígitos verificadores calculados) — só para testes automatizados. */
export function syntheticCpf(): string {
  const d = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const dv = (len: number) => {
    const s = d.slice(0, len).reduce((t, n, i) => t + n * (len + 1 - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  d.push(dv(9));
  d.push(dv(10));
  return d.join("");
}
