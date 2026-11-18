// Testes de integração contra o banco local (npm run db:start). Criam dados próprios e limpam no fim.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { AlreadyPlayed, playGame } from "@/lib/game";
import { bookAppointment } from "@/lib/booking";
import { confirmOrderPaid } from "@/lib/payments";
import { localDate } from "@/lib/slots";

const tag = `itest-${randomBytes(4).toString("hex")}`;
const hash = () => `${tag}-${randomBytes(8).toString("hex")}`;
const users: string[] = [];

async function makeUser(cpfHash: string | null) {
  const u = await db.user.create({ data: { name: "Teste Integração", email: `${tag}-${randomBytes(4).toString("hex")}@test.invalid`, passwordHash: "!", cpfHash } });
  users.push(u.id);
  return u;
}

beforeAll(async () => {
  await db.$queryRaw`SELECT 1`;
});

afterAll(async () => {
  await db.gamePlay.deleteMany({ where: { cpfHash: { startsWith: tag } } });
  await db.appointment.deleteMany({ where: { userId: { in: users } } });
  await db.order.deleteMany({ where: { userId: { in: users } } });
  await db.coupon.deleteMany({ where: { userId: { in: users } } });
  await db.sessionCredit.deleteMany({ where: { userId: { in: users } } });
  await db.user.deleteMany({ where: { id: { in: users } } });
  await db.unit.deleteMany({ where: { slug: { startsWith: tag } } });
  await db.product.deleteMany({ where: { slug: { startsWith: tag } } });
  // devolve os contadores de prêmios ao estado real
  for (const p of await db.prize.findMany()) await db.prize.update({ where: { id: p.id }, data: { awarded: await db.gamePlay.count({ where: { prizeId: p.id } }) } });
  await db.$disconnect();
});

describe("Mini game: uma jogada por CPF", () => {
  it("a mesma conta não joga duas vezes", async () => {
    const u = await makeUser(hash());
    await playGame(u.id);
    await expect(playGame(u.id)).rejects.toBeInstanceOf(AlreadyPlayed);
  });

  it("jogadas simultâneas da mesma conta: só uma vale", async () => {
    const u = await makeUser(hash());
    const results = await Promise.allSettled(Array.from({ length: 6 }, () => playGame(u.id)));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.gamePlay.count({ where: { userId: u.id } })).toBe(1);
  });

  it("o CPF continua bloqueado mesmo se a conta for excluída e recriada", async () => {
    const cpf = hash();
    const a = await makeUser(cpf);
    await playGame(a.id);
    // exclusão da conta: a jogada fica só com o hash do CPF
    await db.gamePlay.updateMany({ where: { userId: a.id }, data: { userId: null } });
    await db.user.update({ where: { id: a.id }, data: { cpfHash: null } });
    const b = await makeUser(cpf);
    await expect(playGame(b.id)).rejects.toBeInstanceOf(AlreadyPlayed);
  });

  it("o prêmio vira cupom pessoal salvo na conta", async () => {
    const u = await makeUser(hash());
    const r = await playGame(u.id);
    if (r.couponCode) {
      const c = await db.coupon.findUnique({ where: { code: r.couponCode } });
      expect(c?.userId).toBe(u.id);
      expect(c?.maxUses).toBe(1);
    }
  });
});

describe("Agendamento: sem duplo agendamento", () => {
  it("reservas simultâneas no mesmo horário respeitam a capacidade", async () => {
    const unit = await db.unit.create({
      data: { slug: `${tag}-unit`, name: "Unidade Teste", address: "Rua Teste", city: "Salvador", capacity: 1, minAdvanceHours: 0, hours: { create: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, open: "08:00", close: "20:00" })) } },
    });
    const svc = await db.service.findFirstOrThrow({ where: { isFreeEvaluation: true } });
    const date = localDate(new Date(Date.now() + 3 * 864e5));
    const people = await Promise.all(Array.from({ length: 5 }, () => makeUser(hash())));
    const results = await Promise.allSettled(people.map((p) => bookAppointment({ unitSlug: unit.slug, serviceSlug: svc.slug, gender: "FEMALE", areaSlugs: [], date, time: "10:00", userId: p.id })));
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(await db.appointment.count({ where: { unitId: unit.id, status: { not: "CANCELED" } } })).toBe(1);
  });
});

describe("Agendamento: regras de quem pode agendar", () => {
  async function ctx() {
    const unit = await db.unit.findFirstOrThrow({ where: { slug: `${tag}-unit` } });
    const date = localDate(new Date(Date.now() + 4 * 864e5));
    return { unit, date };
  }

  it("avaliação grátis: uma por CPF; cancelada libera de novo; sem CPF não pode", async () => {
    const { unit, date } = await ctx();
    const u = await makeUser(hash());
    const book = (time: string) => bookAppointment({ unitSlug: unit.slug, serviceSlug: "avaliacao-gratis", gender: "FEMALE", areaSlugs: [], date, time, userId: u.id });
    const a = await book("11:00");
    await expect(book("12:00")).rejects.toThrow(/já usou/);
    await db.appointment.update({ where: { id: a.id }, data: { status: "CANCELED" } });
    await expect(book("12:00")).resolves.toBeTruthy();
    const noCpf = await makeUser(null);
    await expect(bookAppointment({ unitSlug: unit.slug, serviceSlug: "avaliacao-gratis", gender: "FEMALE", areaSlugs: [], date, time: "13:00", userId: noCpf.id })).rejects.toThrow(/CPF/);
  });

  it("depilação/estética só com crédito de pacote, e o crédito precisa cobrir a área/serviço", async () => {
    const { unit, date } = await ctx();
    const u = await makeUser(hash());
    const base = { unitSlug: unit.slug, gender: "FEMALE" as const, date, userId: u.id };
    await expect(bookAppointment({ ...base, serviceSlug: "depilacao-feminina", areaSlugs: ["axilas"], time: "14:00" })).rejects.toThrow(/pacote/);
    const c = await db.sessionCredit.create({ data: { userId: u.id, label: "Teste axilas", bodyAreaSlug: "axilas", total: 2 } });
    await expect(bookAppointment({ ...base, serviceSlug: "depilacao-feminina", areaSlugs: ["rosto"], time: "14:00", useCreditId: c.id })).rejects.toThrow(/não cobre/);
    await bookAppointment({ ...base, serviceSlug: "depilacao-feminina", areaSlugs: ["axilas"], time: "14:00", useCreditId: c.id });
    expect((await db.sessionCredit.findUniqueOrThrow({ where: { id: c.id } })).used).toBe(1);
    const e = await db.sessionCredit.create({ data: { userId: u.id, label: "Teste facial", serviceSlug: "estetica-facial", total: 1 } });
    await expect(bookAppointment({ ...base, serviceSlug: "estetica-corporal", areaSlugs: [], time: "15:00", useCreditId: e.id })).rejects.toThrow(/não cobre/);
    await bookAppointment({ ...base, serviceSlug: "estetica-facial", areaSlugs: [], time: "15:00", useCreditId: e.id });
    await expect(bookAppointment({ ...base, serviceSlug: "estetica-facial", areaSlugs: [], time: "16:00", useCreditId: e.id })).rejects.toThrow(/não tem mais sessões/);
  });
});

describe("Pagamento: estoque e idempotência", () => {
  it("webhook repetido não baixa estoque duas vezes; pacote gera créditos", async () => {
    const u = await makeUser(null);
    const prod = await db.product.create({ data: { slug: `${tag}-p`, name: "Produto teste", description: "", priceCents: 1000, stock: 3, images: [] } });
    const pack = await db.product.create({ data: { slug: `${tag}-pk`, name: "Pacote teste", type: "PACKAGE", description: "", priceCents: 1000, stock: 99, sessions: 4, images: [] } });
    const order = await db.order.create({
      data: {
        userId: u.id, subtotalCents: 3000, totalCents: 3000, shippingMethod: "pickup", shippingLabel: "Retirada",
        items: { create: [{ productId: prod.id, name: prod.name, type: "PHYSICAL", unitCents: 1000, qty: 2 }, { productId: pack.id, name: pack.name, type: "PACKAGE", unitCents: 1000, qty: 1 }] },
      },
    });
    expect(await confirmOrderPaid(order.id, "T1", "pix", `${tag}:evt`)).toBe("ok");
    expect(await confirmOrderPaid(order.id, "T1", "pix", `${tag}:evt`)).toBe("duplicate");
    expect(await confirmOrderPaid(order.id, "T1", "pix", `${tag}:evt2`)).toBe("duplicate");
    expect((await db.product.findUniqueOrThrow({ where: { id: prod.id } })).stock).toBe(1);
    expect((await db.sessionCredit.findFirstOrThrow({ where: { userId: u.id } })).total).toBe(4);
    await db.paymentEvent.deleteMany({ where: { id: { startsWith: tag } } });
  });

  it("sem estoque no momento do pagamento: cancela e não deixa estoque negativo", async () => {
    const u = await makeUser(null);
    const prod = await db.product.create({ data: { slug: `${tag}-p2`, name: "Produto escasso", description: "", priceCents: 1000, stock: 1, images: [] } });
    const order = await db.order.create({
      data: { userId: u.id, subtotalCents: 2000, totalCents: 2000, shippingMethod: "pickup", shippingLabel: "Retirada", items: { create: [{ productId: prod.id, name: prod.name, type: "PHYSICAL", unitCents: 1000, qty: 2 }] } },
    });
    expect(await confirmOrderPaid(order.id, "T2", "pix", `${tag}:evt3`)).toBe("out_of_stock");
    expect((await db.product.findUniqueOrThrow({ where: { id: prod.id } })).stock).toBe(1);
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("CANCELED");
    await db.paymentEvent.deleteMany({ where: { id: { startsWith: tag } } });
  });
});
