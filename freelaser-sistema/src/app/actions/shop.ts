"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { cartSummary, getCart } from "@/lib/shop";
import { quoteShipping, type ShipOption } from "@/lib/shipping";
import { confirmOrderPaid, createPaymentLink, paymentsSimulated } from "@/lib/payments";
import { addToCart, placeOrder, setCartQty, type CheckoutInput } from "@/lib/checkout";

async function me() {
  const u = await getCurrentUser();
  if (!u) redirect("/entrar?next=/loja");
  return u;
}

export async function addToCartAction(productId: string, variantId: string | null, qty: number): Promise<{ ok: boolean; error?: string }> {
  const r = await addToCart(await me(), productId, variantId, qty);
  if (r.ok) revalidatePath("/", "layout");
  return r;
}

export async function setCartQtyAction(itemId: string, qty: number) {
  await setCartQty(await me(), itemId, qty);
  revalidatePath("/", "layout");
}

export async function quoteAction(cep: string): Promise<ShipOption[]> {
  const u = await me();
  const cart = await getCart(u.id);
  return quoteShipping(cep, cart);
}

export async function previewTotalsAction(couponCode: string | null, shippingCents: number) {
  const u = await me();
  const { totals } = await cartSummary(u.id, couponCode, shippingCents);
  return totals;
}

export async function placeOrderAction(input: CheckoutInput): Promise<{ ok: false; error: string } | { ok: true; url: string }> {
  const r = await placeOrder(await me(), input, "site");
  if (!r.ok) return r;
  revalidatePath("/", "layout");
  return { ok: true, url: r.url };
}

/** "Segunda via": gera um novo link de pagamento para pedido aguardando pagamento. */
export async function payAgainAction(orderId: string) {
  const u = await me();
  const o = await db.order.findFirst({ where: { id: orderId, userId: u.id, status: "AWAITING_PAYMENT" } });
  if (!o) redirect(`/pedido/${orderId}`);
  redirect(await createPaymentLink(o.id));
}

/** Só existe sem credenciais do Mercado Pago (modo de testes). */
export async function simulatePaymentAction(orderId: string, method: string) {
  const u = await me();
  if (!paymentsSimulated()) throw new Error("Pagamento simulado desativado");
  const o = await db.order.findFirst({ where: { id: orderId, userId: u.id } });
  if (!o) redirect("/conta/pedidos");
  await confirmOrderPaid(o.id, `SIM-${o.number}`, method, `sim:${o.id}`);
  redirect(`/pedido/${o.id}?status=sucesso`);
}

