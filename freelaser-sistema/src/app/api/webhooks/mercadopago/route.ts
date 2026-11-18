import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { confirmOrderPaid, fetchMpPayment, verifyMpSignature } from "@/lib/payments";

// Webhook do Mercado Pago. Nunca confia no corpo da notificação: consulta o pagamento na API.
export async function POST(req: Request) {
  const url = new URL(req.url);
  const body = (await req.json().catch(() => ({}))) as { type?: string; data?: { id?: string } };
  const dataId = String(body.data?.id ?? url.searchParams.get("data.id") ?? "");
  const type = body.type ?? url.searchParams.get("type");
  if (type !== "payment" || !dataId) return NextResponse.json({ ignored: true });
  if (!verifyMpSignature(req.headers.get("x-signature"), req.headers.get("x-request-id"), dataId)) return NextResponse.json({ error: "assinatura inválida" }, { status: 401 });

  const p = await fetchMpPayment(dataId);
  if (!p) return NextResponse.json({ error: "pagamento não encontrado" }, { status: 404 });
  const order = await db.order.findUnique({ where: { id: p.external_reference } });
  if (!order) return NextResponse.json({ ignored: true });

  if (p.status === "approved") {
    if (Math.round(p.transaction_amount * 100) !== order.totalCents) {
      await db.order.update({ where: { id: order.id }, data: { notes: `Valor pago divergente: ${p.transaction_amount}` } });
      return NextResponse.json({ error: "valor divergente" }, { status: 409 });
    }
    const r = await confirmOrderPaid(order.id, String(p.id), p.payment_type_id, `mp:${p.id}:approved`);
    return NextResponse.json({ result: r });
  }
  if ((p.status === "refunded" || p.status === "charged_back") && order.status !== "REFUNDED") {
    await db.order.update({ where: { id: order.id }, data: { status: "REFUNDED" } });
  }
  if ((p.status === "rejected" || p.status === "cancelled") && order.status === "AWAITING_PAYMENT") {
    await db.order.update({ where: { id: order.id }, data: { notes: `Pagamento ${p.status} (${p.id}). Cliente pode tentar de novo.` } });
  }
  return NextResponse.json({ ok: true });
}
