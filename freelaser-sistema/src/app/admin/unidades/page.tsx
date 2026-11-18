import Link from "next/link";
import { db } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { hoursText } from "@/lib/queries";
import { addBlock, deleteUnit } from "../actions/catalog";
import { deleteItem } from "../actions/content";
import { AdminForm, Field, PageTitle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

export default async function UnidadesAdmin() {
  const [units, blocks] = await Promise.all([
    db.unit.findMany({ orderBy: { order: "asc" }, include: { hours: true } }),
    db.unitBlock.findMany({ where: { endsAt: { gt: new Date() } }, orderBy: { startsAt: "asc" }, include: { unit: true } }),
  ]);
  return (
    <>
      <PageTitle title="Unidades" help="Endereços, horários, capacidade e bloqueios (feriados, manutenção).">
        <Link href="/admin/unidades/nova" className="btn btn-accent">+ Nova unidade</Link>
      </PageTitle>
      <ul className="grid gap-3 md:grid-cols-3">
        {units.map((u) => (
          <li key={u.id} className="card p-5">
            <p className={`font-heading text-2xl ${u.active ? "" : "text-muted line-through"}`}>{u.name}</p>
            <p className="mt-1 text-sm text-muted">{u.address}, {u.city}</p>
            <p className="mt-1 text-xs">{hoursText(u.hours)}</p>
            <p className="mt-1 text-xs text-muted">{u.capacity} sala(s) · grade de {u.slotMinutes} min</p>
            <div className="mt-4 flex gap-4">
              <Link href={`/admin/unidades/${u.id}`} className="text-sm font-bold text-brand">Editar</Link>
              <ConfirmButton onConfirm={deleteUnit.bind(null, u.id)} confirmText={`Remover a unidade ${u.name}?`}>Remover</ConfirmButton>
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mt-12 mb-3 text-3xl">Bloqueios e feriados</h2>
      <ul className="mb-4 grid gap-2">
        {blocks.map((b) => (
          <li key={b.id} className="card flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
            <span><b>{b.reason}</b> · {b.unit?.name ?? "Todas as unidades"} · {fmtDateTime(b.startsAt)} → {fmtDateTime(b.endsAt)}</span>
            <ConfirmButton onConfirm={deleteItem.bind(null, "unitBlock", b.id)} confirmText="Remover este bloqueio?">Remover</ConfirmButton>
          </li>
        ))}
        {!blocks.length && <li className="text-sm text-muted">Nenhum bloqueio futuro.</li>}
      </ul>
      <details className="card p-6">
        <summary className="cursor-pointer font-bold text-brand">+ Novo bloqueio</summary>
        <div className="mt-4">
          <AdminForm action={addBlock} submit="Bloquear horários">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Unidade">
                <select name="unitId" className="input">
                  <option value="">Todas as unidades</option>
                  {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                </select>
              </Field>
              <Field label="Motivo"><input name="reason" placeholder="Ex.: Feriado de 2 de julho" className="input" /></Field>
              <Field label="Início"><input name="startsAt" type="datetime-local" required className="input" /></Field>
              <Field label="Fim"><input name="endsAt" type="datetime-local" required className="input" /></Field>
            </div>
          </AdminForm>
        </div>
      </details>
    </>
  );
}
