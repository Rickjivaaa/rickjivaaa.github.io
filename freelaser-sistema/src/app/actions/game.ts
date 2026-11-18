"use server";

import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { encryptCpf, hashCpf } from "@/lib/crypto";
import { AlreadyPlayed, playGame, type PlayResult } from "@/lib/game";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";
import { cpfSchema } from "@/lib/validation";

export type GameStatus = "anonymous" | "needs_cpf" | "can_play" | "already_played" | "disabled";

export async function gameStatusAction(): Promise<GameStatus> {
  const s = await getSettings();
  if (!s.game.enabled) return "disabled";
  const u = await getCurrentUser();
  if (!u) return "anonymous";
  if (!u.cpfHash) return "needs_cpf";
  const played = await db.gamePlay.findFirst({ where: { OR: [{ userId: u.id }, { cpfHash: u.cpfHash }] } });
  return played ? "already_played" : "can_play";
}

/** Para quem já tinha conta sem CPF: informa o CPF uma única vez. */
export async function setCpfAction(cpf: string): Promise<{ ok: boolean; error?: string; status?: GameStatus }> {
  const u = await getCurrentUser();
  if (!u) return { ok: false, error: "Entre na sua conta." };
  if (u.cpfHash) return { ok: true, status: await gameStatusAction() };
  const p = cpfSchema.safeParse(cpf);
  if (!p.success) return { ok: false, error: "CPF inválido." };
  const h = hashCpf(p.data);
  if (await db.gamePlay.findUnique({ where: { cpfHash: h } })) return { ok: false, error: "Este CPF já participou! Os cupons ficam na conta que jogou." };
  try {
    await db.user.update({ where: { id: u.id }, data: { cpfHash: h, cpfEnc: encryptCpf(p.data) } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { ok: false, error: "Este CPF já está cadastrado em outra conta." };
    throw e;
  }
  return { ok: true, status: await gameStatusAction() };
}

export async function playAction(): Promise<{ ok: true; result: PlayResult } | { ok: false; reason: "already" | "error"; message: string }> {
  const s = await getSettings();
  if (!s.game.enabled) return { ok: false, reason: "error", message: "O jogo está pausado no momento." };
  const u = await getCurrentUser();
  if (!u) return { ok: false, reason: "error", message: "Entre na sua conta para jogar." };
  const ip = await clientIp();
  if (!(await rateLimit(`play:${ip}`, 10, 3600)) || !(await rateLimit(`play-user:${u.id}`, 3, 3600))) return { ok: false, reason: "error", message: "Muitas tentativas. Tente mais tarde." };
  try {
    return { ok: true, result: await playGame(u.id) };
  } catch (e) {
    if (e instanceof AlreadyPlayed) return { ok: false, reason: "already", message: "Você já participou! Seus cupons estão na sua área do cliente." };
    console.error(e);
    return { ok: false, reason: "error", message: "Não foi possível jogar agora. Tente de novo." };
  }
}

export async function markPopupSeenAction() {
  const u = await getCurrentUser();
  if (u && !u.popupSeenAt) await db.user.update({ where: { id: u.id }, data: { popupSeenAt: new Date() } });
}
