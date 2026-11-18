import Link from "next/link";
import type { OrderStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { brl, fmtDateTime, ORDER_STATUS } from "@/lib/format";
import { PageTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function PedidosAdmin({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const where: Prisma.OrderWhereInput = {};
  if (sp.status && sp.status in ORDER_STATUS) where.status = sp.status as OrderStatus;
  if (sp.q) {
    where.OR = [{ user: { name: { contains: sp.q, mode: "insensitive" } } }, { user: { email: { contains: sp.q, mode: "insensitive" } } }];
    if (/^\d+$/.test(sp.q)) where.OR.push({ number: Number(sp.q) });
  }
  const orders = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, take: 100, include: { user: true } });
  return (
    <>
      <PageTitle title="Pedidos" help="Clique num pedido para mudar o status, informar o rastreio ou reembolsar." />
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Nº do pedido, nome ou e-mail" className="input !w-72" />
        <select name="status" defaultValue={sp.status ?? ""} className="input !w-56" aria-label="Status">
          <option value="">Todos os status</option>
          {Object.entries(ORDER_STATUS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <button className="btn btn-brand">Filtrar</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg text-left text-xs text-muted uppercase">
            <tr><th className="p-3">Pedido</th><th>Cliente</th><th>Data</th><th>Total</th><th>Entrega</th><th>Status</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-line hover:bg-bg">
                <td className="p-3"><Link href={`/admin/loja/pedidos/${o.id}`} className="font-bold text-brand">#{o.number}</Link></td>
                <td>{o.user.name}</td>
                <td>{fmtDateTime(o.createdAt)}</td>
                <td>{brl(o.totalCents)}</td>
                <td className="text-xs">{o.shippingLabel}</td>
                <td><span className="rounded-full bg-brand-soft px-2 py-1 text-xs font-bold text-brand">{ORDER_STATUS[o.status]}</span></td>
              </tr>
            ))}
            {!orders.length && (
              <tr><td colSpan={6} className="p-6 text-center text-muted">Nenhum pedido.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
