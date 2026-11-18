import Link from "next/link";
import { CalendarDays, Package, Ticket, UserPlus } from "lucide-react";
import { db } from "@/lib/db";
import { APPT_STATUS, brl, fmtDateTime, ORDER_STATUS } from "@/lib/format";
import { toUtc } from "@/lib/slots";
import { todayLocal } from "@/lib/booking";
import { paymentsSimulated } from "@/lib/payments";
import { PageTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminHome() {
  const today = todayLocal();
  const from = toUtc(today, "00:00");
  const to = new Date(from.getTime() + 864e5);
  const [orders, appts, newUsers, couponsUsed, pendingComments, nextAppts, lastOrders] = await Promise.all([
    db.order.findMany({ where: { createdAt: { gte: from, lt: to } } }),
    db.appointment.count({ where: { startsAt: { gte: from, lt: to }, status: { not: "CANCELED" } } }),
    db.user.count({ where: { createdAt: { gte: from, lt: to }, role: "CUSTOMER" } }),
    db.order.count({ where: { createdAt: { gte: from, lt: to }, couponCode: { not: null }, status: { in: ["PAID", "PREPARING", "SHIPPED", "DELIVERED"] } } }),
    db.comment.count({ where: { status: "PENDING" } }),
    db.appointment.findMany({ where: { startsAt: { gte: new Date() }, status: { in: ["PENDING", "CONFIRMED"] } }, orderBy: { startsAt: "asc" }, take: 6, include: { unit: true, service: true, user: true, lead: true } }),
    db.order.findMany({ orderBy: { createdAt: "desc" }, take: 6, include: { user: true } }),
  ]);
  const paid = orders.filter((o) => o.paidAt);
  const cards = [
    { Icon: Package, label: "Pedidos hoje", value: orders.length, sub: `${brl(paid.reduce((s, o) => s + o.totalCents, 0))} pagos`, href: "/admin/loja/pedidos" },
    { Icon: CalendarDays, label: "Agendamentos hoje", value: appts, sub: "sem cancelados", href: "/admin/agendamentos" },
    { Icon: UserPlus, label: "Novos clientes", value: newUsers, sub: "cadastros hoje", href: "/admin/clientes" },
    { Icon: Ticket, label: "Cupons usados", value: couponsUsed, sub: "em pedidos pagos hoje", href: "/admin/jogo" },
  ];

  return (
    <>
      <PageTitle title="Visão geral" help="Um resumo do dia. Clique em qualquer cartão para ver os detalhes." />
      {paymentsSimulated() && (
        <p className="mb-6 rounded-2xl bg-accent-soft p-4 text-sm font-semibold">
          Pagamentos em modo de TESTE (simulado). Para cobrar de verdade, configure o Mercado Pago — veja o README.
        </p>
      )}
      {pendingComments > 0 && (
        <Link href="/admin/blog/comentarios" className="mb-6 block rounded-2xl bg-brand-soft p-4 text-sm font-bold text-brand">
          {pendingComments} comentário(s) aguardando moderação →
        </Link>
      )}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ Icon, label, value, sub, href }) => (
          <Link key={label} href={href} className="card p-5 transition hover:-translate-y-1">
            <Icon className="size-6 text-brand" />
            <p className="mt-3 text-sm text-muted">{label}</p>
            <p className="font-heading text-5xl">{value}</p>
            <p className="text-xs text-muted">{sub}</p>
          </Link>
        ))}
      </div>
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="mb-4 text-3xl">Próximos agendamentos</h2>
          <ul className="divide-y divide-line text-sm">
            {nextAppts.map((a) => (
              <li key={a.id} className="flex justify-between gap-3 py-2">
                <span>
                  <b>{fmtDateTime(a.startsAt)}</b> · {a.user?.name ?? a.lead?.name} <span className="text-muted">({a.service.name}, {a.unit.name})</span>
                </span>
                <span className="shrink-0 text-xs font-bold text-brand">{APPT_STATUS[a.status]}</span>
              </li>
            ))}
            {!nextAppts.length && <li className="py-2 text-muted">Nenhum agendamento futuro.</li>}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="mb-4 text-3xl">Últimos pedidos</h2>
          <ul className="divide-y divide-line text-sm">
            {lastOrders.map((o) => (
              <li key={o.id} className="flex justify-between gap-3 py-2">
                <Link href={`/admin/loja/pedidos/${o.id}`} className="hover:text-brand">
                  <b>#{o.number}</b> · {o.user.name} · {brl(o.totalCents)}
                </Link>
                <span className="shrink-0 text-xs font-bold text-brand">{ORDER_STATUS[o.status]}</span>
              </li>
            ))}
            {!lastOrders.length && <li className="py-2 text-muted">Nenhum pedido ainda.</li>}
          </ul>
        </section>
      </div>
    </>
  );
}
