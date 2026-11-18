import "server-only";
import type { Prisma, WalletKind } from "@prisma/client";
import { db } from "./db";
import { randomToken } from "./crypto";
import { getSettings, type Settings } from "./settings";

// Free Cash (cashback) e Jornada (pontos). Tudo é lançamento no extrato (WalletEntry):
// o saldo é a soma dos lançamentos válidos e o campo "ref" deixa cada evento ser lançado uma vez só.

type Tx = Prisma.TransactionClient;
type Entry = { userId: string; kind: WalletKind; amount: number; reason: string; ref: string; orderId?: string; expiresAt?: Date | null };

async function post(e: Entry, tx: Tx = db): Promise<boolean> {
  if (!e.amount) return false;
  const r = await tx.walletEntry.createMany({ data: [e], skipDuplicates: true });
  return r.count > 0;
}

const valid = (now = new Date()): Prisma.WalletEntryWhereInput => ({ OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] });

export async function cashbackBalance(userId: string, tx: Tx = db): Promise<number> {
  const r = await tx.walletEntry.aggregate({ where: { userId, kind: "CASHBACK", ...valid() }, _sum: { amount: true } });
  return Math.max(0, r._sum.amount ?? 0);
}

export async function pointsTotal(userId: string, tx: Tx = db): Promise<number> {
  const r = await tx.walletEntry.aggregate({ where: { userId, kind: "POINTS" }, _sum: { amount: true } });
  return Math.max(0, r._sum.amount ?? 0);
}

const expiry = (s: Settings) => new Date(Date.now() + s.rewards.cashbackValidityDays * 864e5);

/** Quanto de Free Cash pode ser usado num pedido do app (limite % do pedido e saldo). */
export function cashbackUsable(balance: number, payableCents: number, maxUsePercent: number): number {
  const cap = Math.floor((payableCents * Math.min(Math.max(maxUsePercent, 0), 100)) / 100);
  // o pagamento nunca fica zerado: sobra pelo menos R$ 1,00 para o Mercado Pago
  return Math.max(0, Math.min(balance, cap, payableCents - 100));
}

/** Desconta o Free Cash dentro da transação do pedido (com lock por cliente, sem saldo negativo). */
export async function spendCashback(tx: Tx, userId: string, orderId: string, cents: number) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"wallet:" + userId}))`;
  if ((await cashbackBalance(userId, tx)) < cents) throw new Error("Saldo de Free Cash insuficiente.");
  await post({ userId, kind: "CASHBACK", amount: -cents, reason: "Usado no pedido", ref: `spend:${orderId}`, orderId }, tx);
}

/** Pontos da Jornada + prêmios das etapas alcançadas (viram Free Cash). */
export async function addPoints(userId: string, amount: number, reason: string, ref: string) {
  const s = await getSettings();
  if (!s.rewards.journeyEnabled || amount <= 0) return;
  if (!(await post({ userId, kind: "POINTS", amount, reason, ref }))) return;
  const total = await pointsTotal(userId);
  for (const st of s.rewards.steps) {
    if (total >= st.points && st.rewardCents > 0) {
      await post({ userId, kind: "CASHBACK", amount: st.rewardCents, reason: `Jornada: ${st.title}`, ref: `step:${st.points}:${userId}`, expiresAt: expiry(s) });
    }
  }
}

/** Pedido pago: pedidos feitos pelo app geram Free Cash e pontos. */
export async function onOrderPaid(orderId: string) {
  const o = await db.order.findUnique({ where: { id: orderId } });
  if (!o || o.channel !== "app" || !o.paidAt) return;
  const s = await getSettings();
  if (s.rewards.cashbackEnabled) {
    // discountCents já inclui o Free Cash usado; frete não gera cashback
    const base = Math.max(0, o.subtotalCents - o.discountCents);
    const earn = Math.floor((base * s.rewards.cashbackPercent) / 100);
    await post({ userId: o.userId, kind: "CASHBACK", amount: earn, reason: `Compra #${o.number} pelo app`, ref: `earn:${o.id}`, orderId: o.id, expiresAt: expiry(s) });
  }
  await addPoints(o.userId, s.rewards.pointsPerAppOrder, `Compra #${o.number} pelo app`, `order:${o.id}`);
}

/** Pedido cancelado ou reembolsado: devolve o Free Cash usado e retira o que foi ganho. */
export async function onOrderCanceled(orderId: string) {
  const o = await db.order.findUnique({ where: { id: orderId } });
  if (!o) return;
  if (o.cashbackUsedCents > 0) await post({ userId: o.userId, kind: "CASHBACK", amount: o.cashbackUsedCents, reason: `Devolvido: pedido #${o.number} cancelado`, ref: `return:${o.id}`, orderId: o.id });
  const earned = await db.walletEntry.findUnique({ where: { ref: `earn:${o.id}` } });
  if (earned) await post({ userId: o.userId, kind: "CASHBACK", amount: -earned.amount, reason: `Estorno: pedido #${o.number} cancelado`, ref: `reverse:${o.id}`, orderId: o.id });
}

/** Sessão concluída: pontos para o cliente; avaliação de indicada dá pontos para quem indicou. */
export async function onAppointmentDone(appointmentId: string) {
  const a = await db.appointment.findUnique({ where: { id: appointmentId }, include: { service: true, user: true } });
  if (!a?.user || a.status !== "DONE") return;
  const s = await getSettings();
  await addPoints(a.user.id, s.rewards.pointsPerSession, `Sessão: ${a.service.name}`, `done:${a.id}`);
  if (a.service.isFreeEvaluation && a.user.referredById) {
    await addPoints(a.user.referredById, s.rewards.pointsPerReferral, `Indicação: ${a.user.name.split(" ")[0]} fez a avaliação`, `ref:${a.user.id}`);
  }
}

export async function ensureReferralCode(userId: string): Promise<string> {
  const u = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { referralCode: true } });
  if (u.referralCode) return u.referralCode;
  for (;;) {
    const code = `FREE${randomToken(6).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5)}`;
    if (code.length < 9) continue;
    const r = await db.user.updateMany({ where: { id: userId, referralCode: null }, data: { referralCode: code } }).catch(() => null);
    if (r?.count) return code;
    const again = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { referralCode: true } });
    if (again.referralCode) return again.referralCode;
  }
}

/** Liga a conta nova a quem indicou (código digitado no cadastro). */
export async function linkReferral(userId: string, code: unknown) {
  const c = typeof code === "string" ? code.trim().toUpperCase() : "";
  if (!/^FREE[A-Z0-9]{5}$/.test(c)) return;
  const by = await db.user.findUnique({ where: { referralCode: c }, select: { id: true } });
  if (by && by.id !== userId) await db.user.update({ where: { id: userId }, data: { referredById: by.id } });
}

const LEVELS = [
  { min: 0, name: "Bronze" },
  { min: 500, name: "Prata" },
  { min: 1500, name: "Ouro" },
];

export async function rewardsView(userId: string) {
  const s = await getSettings();
  const [cash, points, history, referralCode, referred] = await Promise.all([
    cashbackBalance(userId),
    pointsTotal(userId),
    db.walletEntry.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30 }),
    ensureReferralCode(userId),
    db.user.count({ where: { referredById: userId } }),
  ]);
  const level = [...LEVELS].reverse().find((l) => points >= l.min)!;
  const nextLevel = LEVELS.find((l) => l.min > points) ?? null;
  return {
    name: s.rewards.cashbackName,
    cashbackEnabled: s.rewards.cashbackEnabled,
    cashbackPercent: s.rewards.cashbackPercent,
    cashbackMaxUsePercent: s.rewards.cashbackMaxUsePercent,
    journeyEnabled: s.rewards.journeyEnabled,
    cashCents: cash,
    points,
    level: level.name,
    nextLevel: nextLevel && { name: nextLevel.name, points: nextLevel.min },
    steps: s.rewards.steps.map((st) => ({ ...st, reached: points >= st.points })),
    earn: { session: s.rewards.pointsPerSession, referral: s.rewards.pointsPerReferral, appOrder: s.rewards.pointsPerAppOrder },
    referralCode,
    referred,
    history: history.map((h) => ({ id: h.id, kind: h.kind, amount: h.amount, reason: h.reason, createdAt: h.createdAt, expiresAt: h.expiresAt })),
  };
}
