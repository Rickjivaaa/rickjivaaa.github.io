import "server-only";
import { NextResponse } from "next/server";
import type { User } from "@prisma/client";
import { db } from "./db";
import { randomToken, sha256 } from "./crypto";

// Autenticação do app: mesma tabela Session do site, mas o token vai no header
// Authorization: Bearer (guardado no SecureStore do celular), nunca em cookie.

const TOKEN_DAYS = 90;

export async function issueToken(userId: string): Promise<string> {
  const token = randomToken();
  await db.session.create({ data: { id: sha256(token), userId, expiresAt: new Date(Date.now() + TOKEN_DAYS * 864e5) } });
  return token;
}

function bearer(req: Request): string | null {
  const h = req.headers.get("authorization") ?? "";
  return h.startsWith("Bearer ") ? h.slice(7).trim() || null : null;
}

export async function tokenUser(req: Request): Promise<User | null> {
  const t = bearer(req);
  if (!t) return null;
  const s = await db.session.findUnique({ where: { id: sha256(t) }, include: { user: true } });
  if (!s || s.expiresAt < new Date()) return null;
  return s.user;
}

export async function revokeToken(req: Request) {
  const t = bearer(req);
  if (t) await db.session.deleteMany({ where: { id: sha256(t) } });
}

export function reqIp(req: Request): string {
  const h = req.headers;
  return h.get("cf-connecting-ip") || h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || "app";
}

/** Id da sessão do token atual (para manter só ela ao trocar a senha). */
export function tokenSessionId(req: Request): string | undefined {
  const t = bearer(req);
  return t ? sha256(t) : undefined;
}

export class ApiError extends Error {
  constructor(public status: number, message: string, public fields?: Record<string, string>) {
    super(message);
  }
}

export const ok = (data: unknown) => NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
export const fail = (status: number, error: string, fields?: Record<string, string>) => NextResponse.json({ error, fields }, { status });

export function publicUser(u: User) {
  return { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, hasCpf: !!u.cpfHash, gender: u.gender === "BOTH" ? null : u.gender };
}
