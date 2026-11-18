import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarPlus, Check } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { brl, fmtDateTime, ORDER_STATUS } from "@/lib/format";
import { payAgainAction } from "@/app/actions/shop";
import { PrintButton } from "./print-button";

export const metadata: Metadata = { title: "Pedido", robots: { index: false } };

const FLOW = ["AWAITING_PAYMENT", "PAID", "PREPARING", "SHIPPED", "DELIVERED"] as const;

export default async function PedidoPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ status?: string }> }) {
  const { id } = await params;
  const { status } = await searchParams;
  const u = await requireUser(`/pedido/${id}`);
  const o = await db.order.findUnique({ where: { id }, include: { items: true, pickupUnit: true } });
  if (!o || (o.userId !== u.id && u.role !== "ADMIN")) notFound();
  const credits = await db.sessionCredit.findMany({ where: { orderId: o.id, userId: o.userId } });
  const sessionsLeft = credits.reduce((t, c) => t + c.total - c.used, 0);
  const step = FLOW.indexOf(o.status as (typeof FLOW)[number]);
  const addr = o.address as Record<string, string> | null;

  return (
    <section className="mx-auto max-w-4xl px-4 pt-32 pb-28 sm:px-6">
      {status === "sucesso" && <p className="mb-6 rounded-2xl bg-green-50 p-4 font-bold text-green-800">Recebemos seu pedido! Assim que o pagamento for confirmado você recebe um e-mail.</p>}
      {status === "pendente" && <p className="mb-6 rounded-2xl bg-accent-soft p-4 font-bold">Pagamento pendente. Pix e boleto podem levar alguns minutos para compensar.</p>}
      {status === "erro" && <p className="mb-6 rounded-2xl bg-red-50 p-4 font-bold text-red-800">O pagamento não foi concluído. Você pode tentar de novo abaixo.</p>}

      <p className="text-sm font-bold tracking-[.2em] text-brand uppercase">Pedido</p>
      <h1 className="mt-2 text-6xl">#{o.number}</h1>
      <p className="mt-2 text-muted">Feito em {fmtDateTime(o.createdAt)} · {ORDER_STATUS[o.status]}</p>

      {step >= 0 && (
        <ol className="mt-8 grid grid-cols-5 gap-2" aria-label="Andamento do pedido">
          {FLOW.map((s, i) => (
            <li key={s} className="text-center">
              <span className={`mx-auto grid size-9 place-items-center rounded-full ${i <= step ? "bg-brand text-white" : "bg-line"}`}>{i <= step ? <Check className="size-4" /> : i + 1}</span>
              <span className={`mt-2 block text-xs font-semibold ${i <= step ? "text-brand" : "text-muted"}`}>{ORDER_STATUS[s]}</span>
            </li>
          ))}
        </ol>
      )}

      {credits.length > 0 && (
        <div className="card mt-8 flex flex-wrap items-center justify-between gap-4 bg-brand p-6 text-white">
          <div>
            <p className="font-heading text-3xl">Seu pacote está liberado!</p>
            <p className="text-sm text-white/85">{sessionsLeft} sessão(ões) disponível(is) para agendar quando quiser.</p>
          </div>
          <Link href={credits.length === 1 ? `/agendar?credito=${credits[0].id}` : "/conta/pacotes"} className="btn btn-accent text-lg">
            <CalendarPlus className="size-5" /> Agendar minhas sessões
          </Link>
        </div>
      )}

      {o.status === "AWAITING_PAYMENT" && o.items.some((i) => i.type === "PACKAGE") && (
        <p className="mt-6 rounded-2xl bg-accent-soft p-4 text-sm font-semibold">Assim que o pagamento for confirmado, o botão para agendar suas sessões aparece aqui.</p>
      )}

      {o.status === "AWAITING_PAYMENT" && (
        <form action={payAgainAction.bind(null, o.id)} className="mt-8">
          <button className="btn btn-accent text-lg">Pagar agora (2ª via)</button>
        </form>
      )}

      {o.trackingCode && (
        <p className="card mt-8 p-5">
          Código de rastreio: <b>{o.trackingCode}</b> ·{" "}
          <a href={`https://rastreamento.correios.com.br/app/index.php?objetos=${encodeURIComponent(o.trackingCode)}`} target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline">
            Rastrear
          </a>
        </p>
      )}

      <div className="card mt-8 p-6" id="recibo">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-3xl">Recibo</h2>
          <PrintButton />
        </div>
        <table className="w-full text-sm">
          <thead className="text-left text-muted">
            <tr><th className="pb-2">Item</th><th className="pb-2 text-center">Qtd</th><th className="pb-2 text-right">Valor</th></tr>
          </thead>
          <tbody>
            {o.items.map((i) => (
              <tr key={i.id} className="border-t border-line"><td className="py-2">{i.name}</td><td className="text-center">{i.qty}</td><td className="text-right">{brl(i.unitCents * i.qty)}</td></tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-line"><td colSpan={2} className="pt-3">Subtotal</td><td className="pt-3 text-right">{brl(o.subtotalCents)}</td></tr>
            {o.discountCents > 0 && <tr><td colSpan={2}>Desconto {o.couponCode && `(${o.couponCode})`}</td><td className="text-right">− {brl(o.discountCents)}</td></tr>}
            {o.shippingMethod !== "digital" && <tr><td colSpan={2}>{o.shippingLabel}</td><td className="text-right">{o.shippingCents ? brl(o.shippingCents) : "Grátis"}</td></tr>}
            <tr className="text-lg font-extrabold"><td colSpan={2} className="pt-2">Total</td><td className="pt-2 text-right">{brl(o.totalCents)}</td></tr>
          </tfoot>
        </table>
        <div className="mt-6 grid gap-1 text-sm text-muted">
          {o.pickupUnit && <p>Retirada: {o.pickupUnit.name} — {o.pickupUnit.address}</p>}
          {addr && <p>Entrega: {addr.recipient} — {addr.street}, {addr.number}{addr.complement ? `, ${addr.complement}` : ""}, {addr.district}, {addr.city}/{addr.state} · {addr.cep}</p>}
          {o.paidAt && <p>Pago em {fmtDateTime(o.paidAt)} ({o.paymentMethod})</p>}
        </div>
      </div>
      <Link href="/conta/pedidos" className="mt-8 inline-block font-bold text-brand underline">Ver todos os pedidos</Link>
    </section>
  );
}
