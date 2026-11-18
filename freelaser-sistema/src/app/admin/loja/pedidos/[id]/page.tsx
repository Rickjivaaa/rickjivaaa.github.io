import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { brl, fmtDateTime, ORDER_STATUS } from "@/lib/format";
import { refundOrder, updateOrder } from "../../../actions/shop";
import { AdminForm, Field, PageTitle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

export default async function PedidoAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await db.order.findUnique({ where: { id }, include: { items: true, user: true, pickupUnit: true } });
  if (!o) notFound();
  const addr = o.address as Record<string, string> | null;
  return (
    <>
      <Link href="/admin/loja/pedidos" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-brand">
        <ArrowLeft className="size-4" /> Pedidos
      </Link>
      <PageTitle title={`Pedido #${o.number}`} help={`${fmtDateTime(o.createdAt)} · ${o.user.name} (${o.user.email}${o.user.phone ? `, ${o.user.phone}` : ""})`} />
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <section className="card p-6 text-sm">
          <ul className="divide-y divide-line">
            {o.items.map((i) => (
              <li key={i.id} className="flex justify-between py-2">
                <span>{i.qty}× {i.name}</span>
                <b>{brl(i.unitCents * i.qty)}</b>
              </li>
            ))}
          </ul>
          <dl className="mt-4 grid gap-1">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{brl(o.subtotalCents)}</dd></div>
            {o.discountCents > 0 && <div className="flex justify-between"><dt>Desconto {o.couponCode}</dt><dd>− {brl(o.discountCents)}</dd></div>}
            <div className="flex justify-between"><dt>{o.shippingLabel}</dt><dd>{brl(o.shippingCents)}</dd></div>
            <div className="flex justify-between text-lg font-extrabold"><dt>Total</dt><dd>{brl(o.totalCents)}</dd></div>
          </dl>
          <div className="mt-6 grid gap-1 text-muted">
            <p>
              Pagamento: {o.paymentProvider} · {o.paymentMethod ?? "—"} · ref. {o.paymentRef ?? "—"} {o.paidAt ? `· pago em ${fmtDateTime(o.paidAt)}` : ""}
            </p>
            {o.pickupUnit && <p>Retirada: {o.pickupUnit.name}</p>}
            {addr && (
              <p>
                Entrega: {addr.recipient} — {addr.street}, {addr.number} {addr.complement ?? ""}, {addr.district}, {addr.city}/{addr.state} · {addr.cep}
              </p>
            )}
            {o.notes && <p className="font-semibold text-red-700">{o.notes}</p>}
          </div>
        </section>
        <section className="card p-6">
          <AdminForm action={updateOrder.bind(null, o.id)}>
            <Field label="Status">
              <select name="status" defaultValue={o.status} className="input">
                {Object.entries(ORDER_STATUS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </Field>
            <Field label="Código de rastreio"><input name="trackingCode" defaultValue={o.trackingCode ?? ""} className="input" /></Field>
            <Field label="Observações internas"><textarea name="notes" defaultValue={o.notes ?? ""} rows={3} className="input" /></Field>
            <p className="text-xs text-muted">O cliente recebe um e-mail quando o status ou o rastreio mudam.</p>
          </AdminForm>
          {o.paidAt && o.status !== "REFUNDED" && (
            <div className="mt-6 border-t border-line pt-4">
              <ConfirmButton onConfirm={refundOrder.bind(null, o.id)} confirmText={`Reembolsar ${brl(o.totalCents)} ao cliente?`}>
                Reembolsar pagamento
              </ConfirmButton>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
