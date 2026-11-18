import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { decryptCpf } from "@/lib/crypto";
import { formatPhone, maskCpf } from "@/lib/cpf";
import { APPT_STATUS, brl, fmtDate, fmtDateTime, ORDER_STATUS } from "@/lib/format";
import { addCredits, setRole } from "../../actions/ops";
import { AdminForm, Field, PageTitle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

export default async function ClienteAdmin({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [u, me, areas] = await Promise.all([
    db.user.findUnique({
      where: { id },
      include: {
        orders: { orderBy: { createdAt: "desc" } },
        appointments: { orderBy: { startsAt: "desc" }, include: { service: true, unit: true } },
        credits: true,
        coupons: true,
        gamePlay: { include: { prize: true } },
        addresses: true,
      },
    }),
    getCurrentUser(),
    db.bodyArea.findMany({ orderBy: { order: "asc" }, select: { slug: true, name: true } }),
  ]);
  if (!u) notFound();
  const cpf = u.cpfEnc ? decryptCpf(u.cpfEnc) : null;
  return (
    <>
      <Link href="/admin/clientes" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-brand"><ArrowLeft className="size-4" /> Clientes</Link>
      <PageTitle title={u.name} help={`${u.email} · ${u.phone ? formatPhone(u.phone) : "sem telefone"} · CPF ${cpf ? maskCpf(cpf) : "não informado"} · desde ${fmtDate(u.createdAt)}`}>
        {me?.id !== u.id && (
          <ConfirmButton
            onConfirm={setRole.bind(null, u.id, u.role === "ADMIN" ? "CUSTOMER" : "ADMIN")}
            confirmText={u.role === "ADMIN" ? "Remover acesso ao painel?" : "Dar acesso TOTAL ao painel para esta pessoa?"}
            className="btn btn-ghost !py-2 text-sm text-brand"
          >
            {u.role === "ADMIN" ? "Remover acesso de admin" : "Tornar administrador"}
          </ConfirmButton>
        )}
      </PageTitle>
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card p-6">
          <h2 className="mb-3 text-2xl">Agendamentos</h2>
          <ul className="divide-y divide-line text-sm">
            {u.appointments.map((a) => <li key={a.id} className="py-2">{fmtDateTime(a.startsAt)} · {a.service.name} · {a.unit.name} · <b>{APPT_STATUS[a.status]}</b></li>)}
            {!u.appointments.length && <li className="text-muted">Nenhum.</li>}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="mb-3 text-2xl">Pedidos</h2>
          <ul className="divide-y divide-line text-sm">
            {u.orders.map((o) => <li key={o.id} className="py-2"><Link href={`/admin/loja/pedidos/${o.id}`} className="font-bold text-brand">#{o.number}</Link> · {fmtDate(o.createdAt)} · {brl(o.totalCents)} · {ORDER_STATUS[o.status]}</li>)}
            {!u.orders.length && <li className="text-muted">Nenhum.</li>}
          </ul>
        </section>
        <section className="card p-6">
          <h2 className="mb-3 text-2xl">Créditos de sessão</h2>
          <ul className="mb-4 text-sm">
            {u.credits.map((c) => <li key={c.id}>{c.label}: <b>{c.total - c.used}</b> de {c.total}</li>)}
            {!u.credits.length && <li className="text-muted">Nenhum.</li>}
          </ul>
          <AdminForm action={addCredits.bind(null, u.id)} submit="Adicionar créditos">
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Quantidade"><input name="total" type="number" min={1} max={100} defaultValue={1} className="input" /></Field>
              <Field label="Área">
                <select name="bodyAreaSlug" className="input"><option value="">Qualquer</option>{areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}</select>
              </Field>
              <Field label="Descrição"><input name="label" placeholder="Cortesia" className="input" /></Field>
            </div>
          </AdminForm>
        </section>
        <section className="card p-6 text-sm">
          <h2 className="mb-3 text-2xl">Cupons e mini game</h2>
          <p>Mini game: {u.gamePlay ? `jogou em ${fmtDate(u.gamePlay.createdAt)} — ${u.gamePlay.prize?.name ?? "sem prêmio"}` : "não jogou"}</p>
          <ul className="mt-2">
            {u.coupons.map((c) => <li key={c.id}><span className="font-mono font-bold">{c.code}</span> · {c.description} · {c.usedCount > 0 ? "usado" : "disponível"}</li>)}
          </ul>
          <h3 className="mt-4 font-bold">Endereços</h3>
          {u.addresses.map((a) => <p key={a.id} className="text-muted">{a.street}, {a.number} — {a.city}/{a.state}</p>)}
          <p className="mt-4 text-xs text-muted">Marketing: {u.marketingOptIn ? "aceitou receber" : "não aceitou"} · Termos aceitos em {u.termsAcceptedAt ? fmtDate(u.termsAcceptedAt) : "—"}</p>
        </section>
      </div>
    </>
  );
}
