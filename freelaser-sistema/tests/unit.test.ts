import { describe, expect, it } from "vitest";
import { formatCpf, isValidCpf } from "@/lib/cpf";
import { availablePrizes, drawPrize } from "@/lib/prize-draw";
import { availableSlots, canChange, countOverlaps, toUtc } from "@/lib/slots";
import { computeTotals, validateCoupon, type CouponLike } from "@/lib/cart-math";
import { base32Encode, totp, verifyTotp } from "@/lib/totp";
import { creditAvailable, creditCovers } from "@/lib/booking-rules";

// Gera um CPF sintético válido (só para teste: calcula os dígitos verificadores).
function syntheticCpf(base: string): string {
  const d = base.split("").map(Number);
  const dv = (len: number) => {
    const s = d.slice(0, len).reduce((t, n, i) => t + n * (len + 1 - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  d.push(dv(9));
  d.push(dv(10));
  return d.join("");
}

describe("CPF", () => {
  it("aceita CPF com dígitos verificadores corretos (com ou sem máscara)", () => {
    const cpf = syntheticCpf("123456789");
    expect(isValidCpf(cpf)).toBe(true);
    expect(isValidCpf(formatCpf(cpf))).toBe(true);
  });
  it("recusa dígito verificador errado, tamanho errado e sequências repetidas", () => {
    const cpf = syntheticCpf("123456789");
    const wrong = cpf.slice(0, 10) + ((Number(cpf[10]) + 1) % 10);
    expect(isValidCpf(wrong)).toBe(false);
    expect(isValidCpf("123")).toBe(false);
    expect(isValidCpf("11111111111")).toBe(false);
    expect(isValidCpf("")).toBe(false);
  });
});

describe("Sorteio do mini game", () => {
  const prizes = [
    { id: "a", weight: 50, quantity: null, awarded: 0, active: true },
    { id: "b", weight: 50, quantity: 1, awarded: 1, active: true }, // esgotado
    { id: "c", weight: 50, quantity: null, awarded: 0, active: false }, // inativo
    { id: "d", weight: 25, quantity: 5, awarded: 0, active: true },
  ];
  it("ignora prêmios esgotados e inativos", () => {
    expect(availablePrizes(prizes).map((p) => p.id)).toEqual(["a", "d"]);
  });
  it("respeita os pesos", () => {
    // pool: a(50) + d(25) = 75 → rand < 50/75 sai "a", depois "d"
    expect(drawPrize(prizes, 0)?.id).toBe("a");
    expect(drawPrize(prizes, 0.66)?.id).toBe("a");
    expect(drawPrize(prizes, 0.67)?.id).toBe("d");
    expect(drawPrize(prizes, 0.9999)?.id).toBe("d");
  });
  it("distribuição aproximada em muitas jogadas", () => {
    let a = 0;
    for (let i = 0; i < 10000; i++) if (drawPrize(prizes, Math.random())?.id === "a") a++;
    expect(a / 10000).toBeGreaterThan(0.62);
    expect(a / 10000).toBeLessThan(0.72);
  });
  it("sem prêmios disponíveis não sorteia nada", () => {
    expect(drawPrize([{ id: "x", weight: 1, quantity: 0, awarded: 0, active: true }], 0.5)).toBeNull();
  });
});

describe("Agenda: conflitos e horários livres", () => {
  const date = "2030-03-04"; // segunda-feira
  const base = { date, open: "09:00", close: "12:00", closed: false, slotMinutes: 30, bufferMinutes: 0, capacity: 1, durationMin: 30, minAdvanceHours: 0, maxAdvanceDays: 10000, now: new Date("2030-01-01T00:00:00Z"), existing: [], blocks: [] };
  it("gera a grade dentro do funcionamento", () => {
    expect(availableSlots(base)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "11:30"]);
  });
  it("não oferece horário ocupado quando a capacidade está cheia", () => {
    const existing = [{ startsAt: toUtc(date, "10:00"), endsAt: toUtc(date, "10:30") }];
    expect(availableSlots({ ...base, existing })).not.toContain("10:00");
    expect(availableSlots({ ...base, existing, capacity: 2 })).toContain("10:00");
  });
  it("considera intervalo entre atendimentos e bloqueios", () => {
    const existing = [{ startsAt: toUtc(date, "10:00"), endsAt: toUtc(date, "10:30") }];
    const slots = availableSlots({ ...base, existing, bufferMinutes: 15 });
    expect(slots).not.toContain("09:30");
    expect(slots).not.toContain("10:30");
    const blocks = [{ startsAt: toUtc(date, "09:00"), endsAt: toUtc(date, "10:00") }];
    expect(availableSlots({ ...base, blocks })[0]).toBe("10:00");
  });
  it("respeita a antecedência mínima e dia fechado", () => {
    const now = toUtc(date, "10:10");
    expect(availableSlots({ ...base, now, minAdvanceHours: 1 })).toEqual(["11:30"]);
    expect(availableSlots({ ...base, closed: true })).toEqual([]);
  });
  it("conta sobreposições corretamente (encostar não é conflito)", () => {
    const ex = [{ startsAt: toUtc(date, "10:00"), endsAt: toUtc(date, "10:30") }];
    expect(countOverlaps(ex, { startsAt: toUtc(date, "10:30"), endsAt: toUtc(date, "11:00") })).toBe(0);
    expect(countOverlaps(ex, { startsAt: toUtc(date, "10:15"), endsAt: toUtc(date, "10:45") })).toBe(1);
  });
  it("regra de cancelamento com antecedência", () => {
    const start = toUtc(date, "10:00");
    expect(canChange(start, toUtc(date, "08:00"), 24)).toBe(false);
    expect(canChange(start, new Date(start.getTime() - 25 * 3600e3), 24)).toBe(true);
  });
});

describe("Carrinho e cupons", () => {
  const coupon = (c: Partial<CouponLike>): CouponLike => ({ code: "X", type: "PERCENT", value: 10, minOrderCents: 0, startsAt: null, expiresAt: null, maxUses: null, usedCount: 0, active: true, userId: null, transferable: false, ...c });
  const lines = [
    { unitCents: 5000, qty: 2, stock: 5, physical: true },
    { unitCents: 3000, qty: 1, stock: 99, physical: false },
  ];
  it("soma subtotal, desconto percentual e frete", () => {
    const t = computeTotals(lines, coupon({}), 1500, "u1");
    expect(t).toMatchObject({ subtotal: 13000, discount: 1300, shipping: 1500, total: 13200, couponError: null });
  });
  it("desconto fixo nunca passa do subtotal; frete grátis zera o frete", () => {
    expect(computeTotals(lines, coupon({ type: "FIXED", value: 999999 }), 0, "u1").total).toBe(0);
    expect(computeTotals(lines, coupon({ type: "FREE_SHIPPING" }), 1500, "u1").shipping).toBe(0);
  });
  it("sem itens físicos não cobra frete", () => {
    expect(computeTotals([lines[1]], null, 1500, "u1").shipping).toBe(0);
  });
  it("valida cupom: expirado, esgotado, mínimo, dono e prêmios de clínica", () => {
    expect(validateCoupon(coupon({ expiresAt: new Date(Date.now() - 1000) }), 100, "u1")).toMatch(/expirou/);
    expect(validateCoupon(coupon({ maxUses: 1, usedCount: 1 }), 100, "u1")).toMatch(/utilizado/);
    expect(validateCoupon(coupon({ minOrderCents: 10000 }), 5000, "u1")).toMatch(/a partir/);
    expect(validateCoupon(coupon({ userId: "u2" }), 100, "u1")).toMatch(/outra conta/);
    expect(validateCoupon(coupon({ userId: "u2", transferable: true }), 100, "u1")).toBeNull();
    expect(validateCoupon(coupon({ type: "FREE_SESSION" }), 100, "u1")).toMatch(/clínica/);
  });
  it("detecta quantidade acima do estoque", () => {
    expect(computeTotals([{ unitCents: 100, qty: 6, stock: 5, physical: true }], null, 0, "u1").stockErrors).toBe(1);
  });
});

describe("2FA (TOTP)", () => {
  it("bate com o vetor de teste da RFC 6238 (SHA1)", () => {
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    expect(totp(secret, 59_000)).toBe("287082");
    expect(totp(secret, 1111111109_000)).toBe("081804");
  });
  it("aceita ±30 s e recusa códigos errados", () => {
    const secret = base32Encode(Buffer.from("12345678901234567890"));
    const now = 1_700_000_000_000;
    expect(verifyTotp(secret, totp(secret, now - 30_000), now)).toBe(true);
    expect(verifyTotp(secret, "000000", now)).toBe(false);
  });
});

describe("Créditos de pacote", () => {
  const depil = { slug: "depilacao-feminina", usesBodyAreas: true };
  const facial = { slug: "estetica-facial", usesBodyAreas: false };
  const c = (x: object) => ({ serviceSlug: null, bodyAreaSlug: null, total: 5, used: 0, expiresAt: null, ...x });
  it("pacote de área cobre só aquela área", () => {
    expect(creditCovers(c({ bodyAreaSlug: "axilas" }), depil, ["axilas"])).toBe(true);
    expect(creditCovers(c({ bodyAreaSlug: "axilas" }), depil, ["axilas", "rosto"])).toBe(false);
    expect(creditCovers(c({ bodyAreaSlug: "axilas" }), facial, [])).toBe(false);
  });
  it("pacote de estética cobre só o seu serviço", () => {
    expect(creditCovers(c({ serviceSlug: "estetica-facial" }), facial, [])).toBe(true);
    expect(creditCovers(c({ serviceSlug: "estetica-facial" }), depil, ["axilas"])).toBe(false);
  });
  it("sem saldo ou vencido não está disponível", () => {
    expect(creditAvailable(c({ used: 5 }))).toBe(false);
    expect(creditAvailable(c({ expiresAt: new Date(Date.now() - 1000) }))).toBe(false);
    expect(creditAvailable(c({}))).toBe(true);
  });
});
