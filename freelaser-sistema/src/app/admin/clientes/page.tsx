import Link from "next/link";
import { Download } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { formatPhone } from "@/lib/cpf";
import { PageTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function ClientesAdmin({ searchParams }: { searchParams: Promise<{ q?: string; p?: string }> }) {
  const sp = await searchParams;
  const page = Math.max(0, Number(sp.p) || 0);
  const where: Prisma.UserWhereInput = sp.q
    ? { OR: [{ name: { contains: sp.q, mode: "insensitive" } }, { email: { contains: sp.q, mode: "insensitive" } }, { phone: { contains: sp.q.replace(/\D/g, "") || sp.q } }] }
    : {};
  const [users, total, leads] = await Promise.all([
    db.user.findMany({ where, orderBy: { createdAt: "desc" }, skip: page * 50, take: 50, include: { _count: { select: { orders: true, appointments: true } } } }),
    db.user.count({ where }),
    db.lead.count(),
  ]);
  return (
    <>
      <PageTitle title="Clientes" help={`${total} conta(s) · ${leads} contato(s) de avaliação grátis sem conta (leads).`}>
        <div className="flex gap-2">
          <a href="/api/admin/export?tipo=clientes" className="btn btn-ghost text-brand"><Download className="size-4" /> Clientes (CSV)</a>
          <a href="/api/admin/export?tipo=leads" className="btn btn-ghost text-brand"><Download className="size-4" /> Leads (CSV)</a>
        </div>
      </PageTitle>
      <form className="mb-4 flex gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Buscar por nome, e-mail ou telefone" className="input max-w-md" />
        <button className="btn btn-brand">Buscar</button>
      </form>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg text-left text-xs text-muted uppercase">
            <tr><th className="p-3">Nome</th><th>E-mail</th><th>Telefone</th><th>Desde</th><th>Pedidos</th><th>Agend.</th><th>Marketing</th></tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-line hover:bg-bg">
                <td className="p-3"><Link href={`/admin/clientes/${u.id}`} className="font-bold text-brand">{u.name}</Link>{u.role === "ADMIN" && <span className="ml-2 rounded-full bg-accent px-2 text-[10px] font-bold">ADMIN</span>}</td>
                <td>{u.email}</td>
                <td>{u.phone ? formatPhone(u.phone) : "—"}</td>
                <td>{fmtDate(u.createdAt)}</td>
                <td>{u._count.orders}</td>
                <td>{u._count.appointments}</td>
                <td>{u.marketingOptIn ? "Sim" : "Não"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-4 flex gap-3 text-sm font-bold">
        {page > 0 && <Link href={`/admin/clientes?p=${page - 1}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ""}`} className="text-brand">← Anteriores</Link>}
        {(page + 1) * 50 < total && <Link href={`/admin/clientes?p=${page + 1}${sp.q ? `&q=${encodeURIComponent(sp.q)}` : ""}`} className="text-brand">Próximos →</Link>}
      </div>
    </>
  );
}
