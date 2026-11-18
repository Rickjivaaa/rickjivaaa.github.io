"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, destroySession, getCurrentUser, hashPassword } from "@/lib/auth";
import { checkCredentials, createCustomer } from "@/lib/accounts";
import { randomToken, sha256 } from "@/lib/crypto";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { emailLayout, escapeHtml, queueEmail } from "@/lib/email";
import { keepValues, passwordSchema, type FormState } from "@/lib/validation";

function safeNext(v: FormDataEntryValue | null, fallback = "/conta"): string {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : fallback;
}

/** Cria a conta e já inicia a sessão. Usado na página de cadastro e dentro do pop-up. */
export async function registerCore(fd: FormData): Promise<FormState> {
  const r = await registerInner(fd);
  return r?.ok ? r : { ...r, values: keepValues(fd, ["name", "email", "cpf", "phone", "gender", "referral"]) };
}

async function registerInner(fd: FormData): Promise<FormState> {
  const r = await createCustomer(Object.fromEntries(fd), await clientIp());
  if ("error" in r) return r;
  await createSession(r.user.id);
  return { ok: true };
}

export async function registerAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await registerCore(fd);
  if (!r?.ok) return r;
  redirect(safeNext(fd.get("next")));
}

export async function loginCore(fd: FormData): Promise<FormState> {
  const r = await checkCredentials(Object.fromEntries(fd), await clientIp());
  if ("error" in r) return { ...r, values: keepValues(fd, ["email"]) };
  await createSession(r.user.id);
  return { ok: true };
}

export async function loginAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await loginCore(fd);
  if (!r?.ok) return r;
  const u = await getCurrentUser();
  redirect(safeNext(fd.get("next"), u?.role === "ADMIN" ? "/admin" : "/conta"));
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}

export async function forgotPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") || "").trim().toLowerCase();
  const ip = await clientIp();
  if (!(await rateLimit(`forgot:${ip}`, 5, 3600))) return { error: "Muitas tentativas. Tente mais tarde." };
  const user = await db.user.findUnique({ where: { email } });
  if (user) {
    const token = randomToken();
    await db.passwordResetToken.create({ data: { id: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + 3600e3) } });
    await queueEmail({
      to: user.email,
      subject: "Redefinir sua senha — Freelaser",
      html: emailLayout("Redefinir senha", "<p>Recebemos um pedido para redefinir sua senha. O link vale por 1 hora. Se não foi você, ignore este e-mail.</p>", {
        label: "Criar nova senha",
        href: `${process.env.APP_URL}/redefinir-senha?token=${token}`,
      }),
    });
    if (!process.env.RESEND_API_KEY) console.log(`[dev] link de redefinição: ${process.env.APP_URL}/redefinir-senha?token=${token}`);
  }
  // mesma resposta sempre, para não revelar se o e-mail existe
  return { ok: true, message: "Se este e-mail estiver cadastrado, você vai receber um link para criar uma nova senha." };
}

export async function resetPasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") || "");
  const pw = passwordSchema.safeParse(fd.get("password"));
  if (!pw.success) return { error: pw.error.issues[0].message };
  const row = await db.passwordResetToken.findUnique({ where: { id: sha256(token) } });
  if (!row || row.usedAt || row.expiresAt < new Date()) return { error: "Link inválido ou expirado. Peça um novo." };
  await db.$transaction([
    db.user.update({ where: { id: row.userId }, data: { passwordHash: await hashPassword(pw.data) } }),
    db.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    db.session.deleteMany({ where: { userId: row.userId } }),
  ]);
  await createSession(row.userId);
  redirect("/conta");
}
