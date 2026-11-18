import "server-only";
import { z } from "zod";
import { Prisma, type User } from "@prisma/client";
import { db } from "./db";
import { hashPassword, verifyPassword } from "./auth";
import { decryptCpf, encryptCpf, hashCpf } from "./crypto";
import { formatPhone, maskCpf } from "./cpf";
import { addressSchema, cpfSchema, fieldErrors, passwordSchema, phoneSchema } from "./validation";
import type { AccountError } from "./accounts";
import { rateLimit } from "./rate-limit";

// Dados do cliente compartilhados pelo site (Área do Cliente) e pelo app: as duas telas gravam no mesmo lugar.

type Input = Record<string, unknown>;
type Result = { ok: true } | AccountError;

const profileSchema = z.object({
  name: z.string().trim().min(3).max(80),
  phone: phoneSchema,
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
  gender: z.enum(["FEMALE", "MALE", ""]).optional(),
  cpf: z.string().optional(),
});

export function profileView(u: User) {
  const cpf = u.cpfEnc ? decryptCpf(u.cpfEnc) : null;
  return {
    name: u.name,
    email: u.email,
    phone: u.phone ? formatPhone(u.phone) : "",
    birthDate: u.birthDate?.toISOString().slice(0, 10) ?? "",
    gender: u.gender === "FEMALE" || u.gender === "MALE" ? u.gender : "",
    cpf: cpf ? maskCpf(cpf) : null,
    marketingOptIn: u.marketingOptIn,
  };
}

export async function updateProfile(u: User, input: Input): Promise<Result> {
  const p = profileSchema.safeParse(input);
  if (!p.success) return { error: "Confira os campos.", fields: fieldErrors(p.error) };
  const data: Prisma.UserUpdateInput = {
    name: p.data.name,
    phone: p.data.phone,
    birthDate: p.data.birthDate ? new Date(`${p.data.birthDate}T12:00:00Z`) : null,
    gender: p.data.gender || null,
  };
  // CPF só pode ser informado uma vez (depois, apenas pelo SAC)
  if (!u.cpfHash && p.data.cpf) {
    const cpf = cpfSchema.safeParse(p.data.cpf);
    if (!cpf.success) return { error: "CPF inválido.", fields: { cpf: "CPF inválido" } };
    data.cpfHash = hashCpf(cpf.data);
    data.cpfEnc = encryptCpf(cpf.data);
  }
  try {
    await db.user.update({ where: { id: u.id }, data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "Este CPF já está em outra conta." };
    throw e;
  }
  return { ok: true };
}

/** Troca a senha e desconecta os outros aparelhos (mantém só a sessão `keepSession`). */
export async function changePassword(u: User, current: unknown, next: unknown, keepSession?: string): Promise<Result> {
  if (!(await rateLimit(`pwchange:${u.id}`, 6, 900))) return { error: "Muitas tentativas. Aguarde 15 minutos." };
  if (!(await verifyPassword(String(current || ""), u.passwordHash))) return { error: "Senha atual incorreta." };
  const pw = passwordSchema.safeParse(next);
  if (!pw.success) return { error: pw.error.issues[0].message };
  await db.user.update({ where: { id: u.id }, data: { passwordHash: await hashPassword(pw.data) } });
  await db.session.deleteMany({ where: { userId: u.id, ...(keepSession ? { id: { not: keepSession } } : {}) } });
  return { ok: true };
}

export async function addAddress(u: User, input: Input): Promise<Result> {
  const p = addressSchema.safeParse(input);
  if (!p.success) return { error: "Confira o endereço.", fields: fieldErrors(p.error) };
  const count = await db.address.count({ where: { userId: u.id } });
  if (count >= 10) return { error: "Limite de 10 endereços." };
  await db.address.create({ data: { ...p.data, userId: u.id, isDefault: count === 0 } });
  return { ok: true };
}

export async function deleteAddress(u: User, id: string) {
  const a = await db.address.findFirst({ where: { id, userId: u.id } });
  if (!a) return;
  await db.address.delete({ where: { id } });
  // se apagou o principal, o próximo vira principal
  if (a.isDefault) {
    const next = await db.address.findFirst({ where: { userId: u.id } });
    if (next) await db.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
}

export async function setDefaultAddress(u: User, id: string) {
  await db.$transaction([db.address.updateMany({ where: { userId: u.id }, data: { isDefault: false } }), db.address.updateMany({ where: { id, userId: u.id }, data: { isDefault: true } })]);
}

export async function setMarketing(u: User, on: boolean) {
  await db.user.update({ where: { id: u.id }, data: { marketingOptIn: on } });
}
