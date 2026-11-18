import "server-only";
import { randomInt } from "node:crypto";
import { Prisma } from "@prisma/client";
import { db } from "./db";
import { drawPrize } from "./prize-draw";
import { emailLayout, escapeHtml, queueEmail } from "./email";
import { fmtDate } from "./format";

export class AlreadyPlayed extends Error {}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const code = (prefix: string) => `${prefix || "FREE"}-${Array.from({ length: 6 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("")}`;

export type PlayResult = { prizeName: string; prizeType: string; description: string; couponCode: string | null; expiresAt: string | null };

/**
 * Sorteio 100% no servidor e transacional.
 * Unicidade garantida no banco: GamePlay.userId UNIQUE e GamePlay.cpfHash UNIQUE.
 */
export async function playGame(userId: string): Promise<PlayResult> {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId } });
  if (!user.cpfHash) throw new Error("CPF obrigatório para jogar.");

  try {
    const result = await db.$transaction(async (tx) => {
      // serializa as jogadas para o estoque de prêmios nunca estourar
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('minigame'))`;
      const played = await tx.gamePlay.findFirst({ where: { OR: [{ userId }, { cpfHash: user.cpfHash! }] } });
      if (played) throw new AlreadyPlayed();

      const prizes = await tx.prize.findMany({ orderBy: { order: "asc" } });
      const prize = drawPrize(prizes, randomInt(1_000_000) / 1_000_000);

      let couponCode: string | null = null;
      let expiresAt: Date | null = null;
      if (prize) {
        await tx.prize.update({ where: { id: prize.id }, data: { awarded: { increment: 1 } } });
        if (prize.type !== "NOTHING") {
          expiresAt = new Date(Date.now() + prize.validityDays * 864e5);
          for (let tries = 0; tries < 5 && !couponCode; tries++) {
            const c = code(prize.codePrefix);
            if (!(await tx.coupon.findUnique({ where: { code: c } }))) couponCode = c;
          }
          await tx.coupon.create({
            data: { code: couponCode!, type: prize.type, value: prize.value, description: prize.description, minOrderCents: prize.minOrderCents, rules: prize.rules, maxUses: 1, userId, expiresAt },
          });
        }
      }
      await tx.gamePlay.create({ data: { userId, cpfHash: user.cpfHash!, prizeId: prize?.id ?? null, couponCode } });
      return {
        prizeName: prize?.name ?? "Não foi dessa vez",
        prizeType: prize?.type ?? "NOTHING",
        description: prize?.description ?? "Fique de olho nas promoções exclusivas!",
        couponCode,
        expiresAt: expiresAt?.toISOString() ?? null,
      };
    });

    if (result.couponCode) {
      await queueEmail({
        to: user.email,
        subject: `Você ganhou: ${result.prizeName}!`,
        html: emailLayout(
          "Parabéns! 🎉",
          `<p>Seu prêmio no Raspe e Ganhe: <b>${escapeHtml(result.prizeName)}</b>.</p><p>${escapeHtml(result.description)}</p><p style="font-size:22px;font-weight:bold;letter-spacing:2px">${result.couponCode}</p><p>Válido até ${fmtDate(result.expiresAt!)}. Ele já está salvo em "Meus cupons".</p>`,
          { label: "Ver meus cupons", href: `${process.env.APP_URL}/conta/cupons` },
        ),
      });
    }
    return result;
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw new AlreadyPlayed();
    throw e;
  }
}
