import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { brl, fmtDate, ORDER_STATUS } from "@/lib/format";

export const metadata = { title: "Meus pedidos" };

export default async function PedidosPage() {
  const u = await requireUser("/conta/pedidos");
  const orders = await db.order.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" }, include: { _count: { select: { items: true } } } });
  if (!orders.length)
    return (
      <p className="card p-6 text-muted">
        Você ainda não fez pedidos.{" "}
        <Link href="/loja" className="font-bold text-brand">
          Visitar a loja
        </Link>
      </p>
    );
  return (
    <ul className="grid gap-3">
      {orders.map((o) => (
        <li key={o.id}>
          <Link href={`/pedido/${o.id}`} className="card flex flex-wrap items-center justify-between gap-4 p-5 transition-transform hover:-translate-y-0.5">
            <div>
              <p className="font-heading text-2xl">Pedido #{o.number}</p>
              <p className="text-sm text-muted">
                {fmtDate(o.createdAt)} · {o._count.items} item(ns)
                {o.trackingCode ? ` · rastreio ${o.trackingCode}` : ""}
              </p>
            </div>
            <div className="text-right">
              <p className="font-bold">{brl(o.totalCents)}</p>
              <span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-bold text-brand">{ORDER_STATUS[o.status]}</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
