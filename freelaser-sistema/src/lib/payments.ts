import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./db";
import { randomToken } from "./crypto";
import { emailLayout, escapeHtml, queueEmail } from "./email";
import { brl } from "./format";
import { onOrderCanceled, onOrderPaid } from "./rewards";

// Mercado Pago (Checkout Pro): Pix, cartão de crédito parcelado e boleto numa só integração,
// com sandbox oficial e webhooks. Sem MP_ACCESS_TOKEN, o site usa um pagamento SIMULADO para testes.

const MP = "https://api.mercadopago.com";
// Em produção o modo simulado só liga com ALLOW_SIMULATED_PAYMENTS=1: esquecer a chave do
// Mercado Pago não pode virar "qualquer um paga sem pagar".
export const paymentsSimulated = () =>
  !process.env.MP_ACCESS_TOKEN && (process.env.NODE_ENV !== "production" || process.env.ALLOW_SIMULATED_PAYMENTS === "1");

export async function createPaymentLink(orderId: string): Promise<string> {
  const order = await db.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true, user: true } });
  if (paymentsSimulated()) return `/pedido/${order.id}/simular`;

  const app = process.env.APP_URL!;
  // os itens já vêm com desconto/frete aplicados em uma linha única para bater com o total do pedido
  const body = {
    external_reference: order.id,
    items: [{ id: order.id, title: `Pedido #${order.number} — Freelaser`, quantity: 1, unit_price: order.totalCents / 100, currency_id: "BRL" }],
    payer: { email: order.user.email, name: order.user.name },
    payment_methods: { installments: 12 },
    back_urls: { success: `${app}/pedido/${order.id}?status=sucesso`, pending: `${app}/pedido/${order.id}?status=pendente`, failure: `${app}/pedido/${order.id}?status=erro` },
    auto_return: "approved",
    notification_url: `${app}/api/webhooks/mercadopago`,
    statement_descriptor: "FREELASER",
  };
  const res = await fetch(`${MP}/checkout/preferences`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "Content-Type": "application/json", "X-Idempotency-Key": `${order.id}-${randomToken(8)}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`Mercado Pago: ${res.status} ${await res.text()}`);
  const pref = (await res.json()) as { id: string; init_point: string; sandbox_init_point: string };
  await db.order.update({ where: { id: order.id }, data: { paymentRef: pref.id } });
  return process.env.MP_ACCESS_TOKEN!.startsWith("TEST-") ? pref.sandbox_init_point : pref.init_point;
}

export async function fetchMpPayment(id: string) {
  const res = await fetch(`${MP}/v1/payments/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}` } });
  if (!res.ok) return null;
  return (await res.json()) as { id: number; status: string; external_reference: string; transaction_amount: number; payment_type_id: string };
}

/** Valida o header x-signature do webhook (manifest "id:...;request-id:...;ts:...;"). */
export function verifyMpSignature(xSignature: string | null, xRequestId: string | null, dataId: string): boolean {
  const secret = process.env.MP_WEBHOOK_SECRET;
  if (!secret) return true; // sem segredo configurado, a segurança vem de consultar o pagamento na API
  if (!xSignature) return false;
  const parts = Object.fromEntries(xSignature.split(",").map((p) => p.trim().split("=") as [string, string]));
  const manifest = `id:${dataId.toLowerCase()};request-id:${xRequestId ?? ""};ts:${parts.ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  try {
    return timingSafeEqual(Buffer.from(expected), Buffer.from(parts.v1 ?? ""));
  } catch {
    return false;
  }
}

/**
 * Confirma o pagamento de forma idempotente e transacional:
 * baixa estoque (sem deixar negativo), conta uso de cupom, gera créditos de pacotes e vales-presente.
 * Se faltar estoque, o pedido é cancelado e marcado para reembolso.
 */
export async function confirmOrderPaid(orderId: string, paymentRef: string, method: string, eventId: string): Promise<"ok" | "duplicate" | "out_of_stock"> {
  const result = await db.$transaction(async (tx) => {
    const seen = await tx.paymentEvent.findUnique({ where: { id: eventId } });
    if (seen) return "duplicate" as const;
    await tx.paymentEvent.create({ data: { id: eventId, payload: { orderId, paymentRef, method } } });

    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: { include: { product: true } } } });
    if (!order || order.stockApplied || order.status !== "AWAITING_PAYMENT") return "duplicate" as const;

    for (const it of order.items) {
      if (it.type !== "PHYSICAL") continue;
      const r = it.variantId
        ? await tx.productVariant.updateMany({ where: { id: it.variantId, stock: { gte: it.qty } }, data: { stock: { decrement: it.qty } } })
        : await tx.product.updateMany({ where: { id: it.productId, stock: { gte: it.qty } }, data: { stock: { decrement: it.qty } } });
      if (r.count === 0) throw new OutOfStock();
    }

    if (order.couponCode) await tx.coupon.update({ where: { code: order.couponCode }, data: { usedCount: { increment: 1 } } });

    for (const it of order.items) {
      if (it.type === "PACKAGE" && it.product.sessions) {
        await tx.sessionCredit.create({
          data: { userId: order.userId, label: it.name, bodyAreaSlug: it.product.bodyAreaSlug, serviceSlug: it.product.serviceSlug, total: it.product.sessions * it.qty, orderId: order.id, expiresAt: new Date(Date.now() + 365 * 864e5) },
        });
      }
      if (it.type === "GIFT_CARD") {
        for (let n = 0; n < it.qty; n++) {
          await tx.coupon.create({
            data: { code: `VALE-${randomToken(5).toUpperCase().replace(/[^A-Z0-9]/g, "X")}`, type: "FIXED", value: it.unitCents, description: `Vale-presente Freelaser de ${brl(it.unitCents)} — pode ser usado por qualquer pessoa`, maxUses: 1, userId: order.userId, transferable: true, expiresAt: new Date(Date.now() + 365 * 864e5) },
          });
        }
      }
    }
    await tx.order.update({ where: { id: order.id }, data: { status: "PAID", paidAt: new Date(), paymentRef, paymentMethod: method, stockApplied: true } });
    return "ok" as const;
  }).catch(async (e) => {
    if (!(e instanceof OutOfStock)) throw e;
    await db.paymentEvent.upsert({ where: { id: eventId }, create: { id: eventId, payload: { orderId, outOfStock: true } }, update: {} });
    await db.order.update({ where: { id: orderId }, data: { status: "CANCELED", paymentRef, paymentMethod: method, notes: "Pago, mas sem estoque: REEMBOLSAR o cliente." } });
    await refundPayment(paymentRef).catch(() => {});
    return "out_of_stock" as const;
  });

  if (result === "ok") await onOrderPaid(orderId);
  if (result === "out_of_stock") await onOrderCanceled(orderId);
  if (result !== "duplicate") {
    const o = await db.order.findUnique({ where: { id: orderId }, include: { user: true, items: true } });
    if (o) {
      const ok = result === "ok";
      await queueEmail({
        to: o.user.email,
        subject: ok ? `Pagamento confirmado — pedido #${o.number}` : `Pedido #${o.number} cancelado`,
        html: emailLayout(
          ok ? "Pagamento confirmado!" : "Não conseguimos concluir seu pedido",
          ok
            ? `<p>Recebemos o pagamento do pedido <b>#${o.number}</b> (${escapeHtml(brl(o.totalCents))}). Pacotes viram créditos na sua conta e vales-presente aparecem em "Meus cupons".</p>`
            : `<p>Um item do pedido <b>#${o.number}</b> esgotou antes da confirmação. O valor será estornado integralmente.</p>`,
          ok && o.items.some((i) => i.type === "PACKAGE")
            ? { label: "Agendar minhas sessões", href: `${process.env.APP_URL}/pedido/${o.id}` }
            : { label: "Ver pedido", href: `${process.env.APP_URL}/pedido/${o.id}` },
        ),
      });
    }
  }
  return result;
}

class OutOfStock extends Error {}

export async function refundPayment(paymentRef: string | null) {
  if (!paymentRef || paymentsSimulated() || !/^\d+$/.test(paymentRef)) return;
  await fetch(`${MP}/v1/payments/${paymentRef}/refunds`, { method: "POST", headers: { Authorization: `Bearer ${process.env.MP_ACCESS_TOKEN}`, "X-Idempotency-Key": `refund-${paymentRef}` } });
}
