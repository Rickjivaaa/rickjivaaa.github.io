// Cálculo de carrinho e cupom — funções puras, testadas em tests/cart.test.ts.

export type CartLine = { unitCents: number; qty: number; stock: number; physical: boolean };

export type CouponLike = {
  code: string;
  type: "PERCENT" | "FIXED" | "FREE_SHIPPING" | "GIFT" | "FREE_SESSION";
  value: number;
  minOrderCents: number;
  startsAt: Date | null;
  expiresAt: Date | null;
  maxUses: number | null;
  usedCount: number;
  active: boolean;
  userId: string | null;
  transferable: boolean;
};

export function validateCoupon(c: CouponLike | null, subtotal: number, userId: string, now = new Date()): string | null {
  if (!c || !c.active) return "Cupom inválido.";
  if (c.userId && c.userId !== userId && !c.transferable) return "Este cupom pertence a outra conta.";
  if (c.startsAt && c.startsAt > now) return "Este cupom ainda não está valendo.";
  if (c.expiresAt && c.expiresAt < now) return "Este cupom expirou.";
  if (c.maxUses != null && c.usedCount >= c.maxUses) return "Este cupom já foi utilizado.";
  if (c.type === "GIFT" || c.type === "FREE_SESSION") return "Este prêmio é resgatado na clínica, não na loja.";
  if (subtotal < c.minOrderCents) return `Válido para compras a partir de R$ ${(c.minOrderCents / 100).toFixed(2).replace(".", ",")}.`;
  return null;
}

export function computeTotals(lines: CartLine[], coupon: CouponLike | null, shippingCents: number, userId: string, now = new Date()) {
  const subtotal = lines.reduce((s, l) => s + l.unitCents * l.qty, 0);
  const needsShipping = lines.some((l) => l.physical);
  let shipping = needsShipping ? Math.max(0, shippingCents) : 0;
  let discount = 0;
  const couponError = coupon ? validateCoupon(coupon, subtotal, userId, now) : null;
  if (coupon && !couponError) {
    if (coupon.type === "PERCENT") discount = Math.round((subtotal * Math.min(coupon.value, 100)) / 100);
    else if (coupon.type === "FIXED") discount = Math.min(coupon.value, subtotal);
    else if (coupon.type === "FREE_SHIPPING") shipping = 0;
  }
  const stockErrors = lines.filter((l) => l.qty > l.stock).length;
  return { subtotal, discount, shipping, total: Math.max(0, subtotal - discount + shipping), couponError, needsShipping, stockErrors };
}
