import "server-only";
import { z } from "zod";
import type { User } from "@prisma/client";
import { db } from "./db";
import { cartSummary, getCart } from "./shop";
import { quoteShipping } from "./shipping";
import { createPaymentLink, paymentsSimulated } from "./payments";
import { emailLayout, queueEmail } from "./email";
import { brl } from "./format";
import { addressSchema } from "./validation";
import { getSettings } from "./settings";
import { cashbackBalance, cashbackUsable, spendCashback } from "./rewards";

// Carrinho e fechamento do pedido, compartilhados pelo site e pelo app (o carrinho é o mesmo nos dois).

export async function addToCart(u: User, productId: string, variantId: string | null, qty: number): Promise<{ ok: true } | { ok: false; error: string }> {
  const q = z.number().int().min(1).max(20).safeParse(qty);
  if (!q.success) return { ok: false, error: "Quantidade inválida." };
  const p = await db.product.findFirst({ where: { id: productId, active: true }, include: { variants: true } });
  if (!p) return { ok: false, error: "Produto indisponível." };
  const v = variantId ? p.variants.find((x) => x.id === variantId) : null;
  if (p.variants.length && !v) return { ok: false, error: "Escolha uma opção." };
  const stock = v ? v.stock : p.stock;
  const key = v?.id ?? "";
  const cur = await db.cartItem.findUnique({ where: { userId_productId_variantKey: { userId: u.id, productId, variantKey: key } } });
  const total = (cur?.qty ?? 0) + q.data;
  if (total > stock) return { ok: false, error: stock > 0 ? `Só temos ${stock} em estoque.` : "Produto esgotado." };
  await db.cartItem.upsert({
    where: { userId_productId_variantKey: { userId: u.id, productId, variantKey: key } },
    create: { userId: u.id, productId, variantId: v?.id ?? null, variantKey: key, qty: q.data },
    update: { qty: total },
  });
  return { ok: true };
}

export async function setCartQty(u: User, itemId: string, qty: number) {
  if (qty <= 0) return void (await db.cartItem.deleteMany({ where: { id: itemId, userId: u.id } }));
  const it = await db.cartItem.findFirst({ where: { id: itemId, userId: u.id }, include: { product: true, variant: true } });
  if (!it) return;
  const stock = it.variant ? it.variant.stock : it.product.stock;
  await db.cartItem.update({ where: { id: it.id }, data: { qty: Math.min(qty, Math.max(stock, 1), 20) } });
}

const checkoutSchema = z.object({
  shippingId: z.string().min(1).max(60),
  addressId: z.string().max(40).optional(),
  newAddress: addressSchema.optional(),
  cep: z.string().optional(),
  coupon: z.string().max(40).optional(),
  useCashback: z.boolean().optional(),
});
export type CheckoutInput = z.input<typeof checkoutSchema>;

/** Prévia do Free Cash no checkout do app: saldo e quanto dá para usar neste pedido. */
export async function cashbackPreview(userId: string, payableCents: number) {
  const s = await getSettings();
  if (!s.rewards.cashbackEnabled) return { enabled: false, name: s.rewards.cashbackName, balance: 0, usable: 0, earnPercent: 0 };
  const balance = await cashbackBalance(userId);
  return { enabled: true, name: s.rewards.cashbackName, balance, usable: cashbackUsable(balance, payableCents, s.rewards.cashbackMaxUsePercent), earnPercent: s.rewards.cashbackPercent };
}

/**
 * Cria o pedido com preços, frete e cupom recalculados no servidor.
 * Free Cash só entra quando channel = "app" (regra da Freelaser: ganho e uso só pelo aplicativo).
 */
export async function placeOrder(u: User, input: CheckoutInput, channel: "site" | "app"): Promise<{ ok: false; error: string } | { ok: true; url: string; orderId: string }> {
  const p = checkoutSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Confira os dados do checkout." };
  const d = p.data;

  const cart = await getCart(u.id);
  if (!cart.length) return { ok: false, error: "Seu carrinho está vazio." };
  const over = cart.find((i) => i.qty > i.stock);
  if (over) return { ok: false, error: `Estoque insuficiente para "${over.name}" (disponível: ${over.stock}).` };

  // endereço (salva um novo, se informado)
  let address: Record<string, string | null> | null = null;
  if (cart.some((i) => i.physical) && !d.shippingId.startsWith("pickup:")) {
    if (d.newAddress) {
      const a = await db.address.create({ data: { ...d.newAddress, userId: u.id } });
      address = { ...a } as unknown as Record<string, string | null>;
    } else if (d.addressId) {
      const a = await db.address.findFirst({ where: { id: d.addressId, userId: u.id } });
      if (!a) return { ok: false, error: "Endereço não encontrado." };
      address = { ...a } as unknown as Record<string, string | null>;
    } else return { ok: false, error: "Informe o endereço de entrega." };
  }

  // frete recalculado no servidor
  const options = await quoteShipping(String(address?.cep ?? d.cep ?? ""), cart);
  const ship = options.find((o) => o.id === d.shippingId);
  if (!ship) return { ok: false, error: "Opção de frete inválida. Calcule o frete novamente." };

  const { totals, coupon } = await cartSummary(u.id, d.coupon || null, ship.cents);
  if (d.coupon && totals.couponError) return { ok: false, error: totals.couponError };
  if (totals.total <= 0) return { ok: false, error: "Total inválido." };

  const cash = channel === "app" && d.useCashback ? (await cashbackPreview(u.id, totals.total)).usable : 0;

  let order;
  try {
    order = await db.$transaction(async (tx) => {
      const o = await tx.order.create({
        data: {
          userId: u.id,
          channel,
          subtotalCents: totals.subtotal,
          discountCents: totals.discount + cash,
          cashbackUsedCents: cash,
          shippingCents: totals.shipping,
          totalCents: totals.total - cash,
          couponCode: coupon && !totals.couponError ? coupon.code : null,
          shippingMethod: ship.id,
          shippingLabel: ship.label,
          pickupUnitId: ship.pickupUnitId ?? null,
          address: address ?? undefined,
          paymentProvider: paymentsSimulated() ? "simulado" : "mercadopago",
          items: { create: cart.map((i) => ({ productId: i.productId, variantId: i.variantId, name: i.name, type: i.type, unitCents: i.unitCents, qty: i.qty })) },
        },
      });
      if (cash > 0) await spendCashback(tx, u.id, o.id, cash);
      await tx.cartItem.deleteMany({ where: { userId: u.id } });
      return o;
    });
  } catch (e) {
    if (e instanceof Error && /Free Cash/.test(e.message)) return { ok: false, error: "Seu saldo mudou. Confira o carrinho e tente de novo." };
    throw e;
  }

  await queueEmail({
    to: u.email,
    subject: `Pedido #${order.number} recebido`,
    html: emailLayout("Pedido recebido!", `<p>Seu pedido <b>#${order.number}</b> de ${brl(order.totalCents)} foi criado e aguarda pagamento.</p>`, { label: "Acompanhar pedido", href: `${process.env.APP_URL}/pedido/${order.id}` }),
  });
  try {
    return { ok: true, url: await createPaymentLink(order.id), orderId: order.id };
  } catch (e) {
    console.error(e);
    return { ok: true, url: `/pedido/${order.id}?status=erro`, orderId: order.id };
  }
}
