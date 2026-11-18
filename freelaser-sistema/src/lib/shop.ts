import "server-only";
import { db } from "./db";
import { computeTotals, type CouponLike } from "./cart-math";

export function effectivePrice(p: { priceCents: number; salePriceCents: number | null }, v?: { priceCents: number | null } | null): number {
  if (v?.priceCents != null) return v.priceCents;
  return p.salePriceCents != null && p.salePriceCents < p.priceCents ? p.salePriceCents : p.priceCents;
}

export async function getCart(userId: string) {
  const items = await db.cartItem.findMany({ where: { userId }, include: { product: true, variant: true }, orderBy: { id: "asc" } });
  return items
    .filter((i) => i.product.active)
    .map((i) => ({
      id: i.id,
      productId: i.productId,
      variantId: i.variantId,
      slug: i.product.slug,
      name: i.product.name + (i.variant ? ` — ${i.variant.name}` : ""),
      image: i.product.images[0] ?? null,
      type: i.product.type,
      unitCents: effectivePrice(i.product, i.variant),
      qty: i.qty,
      stock: i.variant ? i.variant.stock : i.product.stock,
      weightGrams: i.product.weightGrams,
      physical: i.product.type === "PHYSICAL",
    }));
}

export type Cart = Awaited<ReturnType<typeof getCart>>;

export async function findCoupon(code: string | null | undefined): Promise<CouponLike | null> {
  if (!code) return null;
  return db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
}

export async function cartSummary(userId: string, couponCode: string | null, shippingCents: number) {
  const cart = await getCart(userId);
  const coupon = await findCoupon(couponCode);
  return { cart, coupon, totals: computeTotals(cart, coupon, shippingCents, userId) };
}
