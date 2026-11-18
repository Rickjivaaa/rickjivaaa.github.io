import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";

const COOKIE = "fl_session";
const MAX_AGE_DAYS = 30;

export async function hashPassword(pw: string): Promise<string> {
  return bcrypt.hash(pw, 12);
}

export async function verifyPassword(pw: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pw, hash);
}

let dummy: string | undefined;
/** Hash válido usado quando o e-mail não existe, para o tempo de resposta ser igual. */
export async function dummyHash(): Promise<string> {
  return (dummy ??= await bcrypt.hash("senha-inexistente", 12));
}

export async function createSession(userId: string): Promise<void> {
  const token = randomToken();
  const expiresAt = new Date(Date.now() + MAX_AGE_DAYS * 864e5);
  await db.session.create({ data: { id: sha256(token), userId, expiresAt } });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

/** Id da sessão do cookie atual (hash do token). */
export async function currentSessionId(): Promise<string | undefined> {
  const t = (await cookies()).get(COOKIE)?.value;
  return t ? sha256(t) : undefined;
}

export async function destroySession(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { id: sha256(token) } });
  jar.delete(COOKIE);
}

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  const s = await db.session.findUnique({ where: { id: sha256(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date()) return null;
  return s.user;
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** Exige login; se não houver, manda para /entrar e volta para `next` depois. */
export async function requireUser(next = "/conta"): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) redirect(`/entrar?next=${encodeURIComponent(next)}`);
  return u;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u) redirect("/entrar?next=/admin");
  if (u.role !== "ADMIN") redirect("/");
  return u;
}

/** 2FA obrigatório para administradores: sempre no site publicado; no PC só com REQUIRE_ADMIN_2FA=1. */
export const admin2faRequired = () => process.env.NODE_ENV === "production" || process.env.REQUIRE_ADMIN_2FA === "1";

/** Admin que ainda precisa ativar o 2FA antes de usar o painel. */
export const needs2fa = (u: { role: string; totpSecretEnc: string | null }) => u.role === "ADMIN" && !u.totpSecretEnc && admin2faRequired();

/** Para server actions do admin: lança em vez de redirecionar. `setup2fa` libera só a ativação do 2FA. */
export async function assertAdmin(setup2fa = false): Promise<CurrentUser> {
  const u = await getCurrentUser();
  if (!u || u.role !== "ADMIN") throw new Error("Acesso negado");
  if (!setup2fa && needs2fa(u)) throw new Error("Ative a verificação em duas etapas para usar o painel");
  return u;
}

export const SESSION_COOKIE = COOKIE;
