import Link from "next/link";
import { Download } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { brl, fmtDateTime } from "@/lib/format";
import { centsToInput } from "@/lib/admin";
import { saveGameSettings, savePrize } from "../actions/ops";
import { deleteItem } from "../actions/content";
import { AdminForm, Field, PageTitle, Toggle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

const TYPES: Record<string, string> = { PERCENT: "Cupom de % na loja", FIXED: "Cupom de R$ na loja", GIFT: "Brinde", FREE_SESSION: "Sessão grátis", NOTHING: "Tente na próxima" };

type Prize = { id: string; name: string; type: string; value: number; codePrefix: string; description: string; validityDays: number; minOrderCents: number; rules: string | null; quantity: number | null; awarded: number; weight: number; active: boolean };

function PrizeFields({ p }: { p?: Prize }) {
  return (
    <div className="grid gap-3 sm:grid-cols-4">
      <Field label="Nome do prêmio"><input name="name" defaultValue={p?.name} required className="input" /></Field>
      <Field label="Tipo">
        <select name="type" defaultValue={p?.type ?? "PERCENT"} className="input">{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
      </Field>
      <Field label="Valor" help="% ou R$"><input name="value" defaultValue={p ? (p.type === "FIXED" ? centsToInput(p.value) : String(p.value)) : ""} className="input" /></Field>
      <Field label="Início do código" help="Ex.: FREE10"><input name="codePrefix" defaultValue={p?.codePrefix ?? "FREE"} className="input uppercase" /></Field>
      <Field label="Descrição (o cliente vê)" wide><input name="description" defaultValue={p?.description} className="input" /></Field>
      <Field label="Regras"><input name="rules" defaultValue={p?.rules ?? ""} placeholder="Ex.: válido para axilas" className="input" /></Field>
      <Field label="Validade (dias)"><input name="validityDays" type="number" min={1} defaultValue={p?.validityDays ?? 30} className="input" /></Field>
      <Field label="Compra mínima (R$)"><input name="minOrder" defaultValue={centsToInput(p?.minOrderCents || null)} className="input" /></Field>
      <Field label="Quantidade disponível" help="Vazio = ilimitado"><input name="quantity" type="number" min={0} defaultValue={p?.quantity ?? ""} className="input" /></Field>
      <Field label="Chance (peso)" help="Peso relativo: 40 sai 4× mais que 10."><input name="weight" type="number" min={0} defaultValue={p?.weight ?? 10} className="input" /></Field>
      <div className="self-end"><Toggle name="active" defaultChecked={p?.active ?? true} label="Ativo" /></div>
    </div>
  );
}

export default async function JogoAdmin() {
  const [s, prizes, plays, total] = await Promise.all([
    getSettings(),
    db.prize.findMany({ orderBy: { order: "asc" } }),
    db.gamePlay.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { user: true, prize: true } }),
    db.gamePlay.count(),
  ]);
  const activeWeight = prizes.filter((p) => p.active && (p.quantity == null || p.awarded < p.quantity)).reduce((t, p) => t + p.weight, 0);
  return (
    <>
      <PageTitle title="Mini game e cupons" help="Raspadinha: uma jogada por CPF, sorteio feito no servidor, prêmio vira cupom na conta do cliente.">
        <a href="/api/admin/export?tipo=jogo" className="btn btn-ghost text-brand"><Download className="size-4" /> Relatório (CSV)</a>
      </PageTitle>
      <AdminForm action={saveGameSettings}>
        <section className="card grid gap-4 p-6">
          <Toggle name="enabled" defaultChecked={s.game.enabled} label="Jogo ativo" />
          <Field label="Regulamento curto (aparece no pop-up e na página de regulamento)">
            <textarea name="regulation" defaultValue={s.game.regulation} rows={4} className="input" />
          </Field>
        </section>
      </AdminForm>

      <h2 className="mt-12 mb-3 text-3xl">Prêmios</h2>
      <ul className="grid gap-3">
        {prizes.map((p) => {
          const avail = p.active && (p.quantity == null || p.awarded < p.quantity);
          return (
            <li key={p.id} className="card p-5">
              <details>
                <summary className="flex cursor-pointer flex-wrap items-center justify-between gap-2">
                  <span className="font-bold">{p.name} <span className="text-xs font-normal text-muted">({TYPES[p.type]}{p.type === "FIXED" ? ` ${brl(p.value)}` : p.type === "PERCENT" ? ` ${p.value}%` : ""})</span></span>
                  <span className="text-xs">
                    Saíram {p.awarded}{p.quantity != null ? ` de ${p.quantity}` : ""} · chance {avail && activeWeight ? `${((p.weight / activeWeight) * 100).toFixed(1)}%` : "0% (esgotado/inativo)"}
                  </span>
                </summary>
                <div className="mt-4">
                  <AdminForm action={savePrize.bind(null, p.id)}><PrizeFields p={p} /></AdminForm>
                  <div className="mt-2"><ConfirmButton onConfirm={deleteItem.bind(null, "prize", p.id)} confirmText="Excluir este prêmio? (prefira desativar)">Excluir prêmio</ConfirmButton></div>
                </div>
              </details>
            </li>
          );
        })}
      </ul>
      <details className="card mt-4 p-6">
        <summary className="cursor-pointer font-bold text-brand">+ Novo prêmio</summary>
        <div className="mt-4"><AdminForm action={savePrize.bind(null, null)} submit="Criar prêmio"><PrizeFields /></AdminForm></div>
      </details>

      <h2 className="mt-12 mb-3 text-3xl">Últimas jogadas ({total})</h2>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg text-left text-xs text-muted uppercase"><tr><th className="p-3">Quando</th><th>Cliente</th><th>Prêmio</th><th>Cupom</th></tr></thead>
          <tbody>
            {plays.map((g) => (
              <tr key={g.id} className="border-t border-line">
                <td className="p-3">{fmtDateTime(g.createdAt)}</td>
                <td>{g.user ? <Link href={`/admin/clientes/${g.user.id}`} className="text-brand">{g.user.name}</Link> : "(conta excluída)"}</td>
                <td>{g.prize?.name ?? "—"}</td>
                <td className="font-mono">{g.couponCode ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
