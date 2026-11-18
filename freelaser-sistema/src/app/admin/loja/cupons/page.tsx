import { db } from "@/lib/db";
import { brl, fmtDate } from "@/lib/format";
import { saveCoupon } from "../../actions/shop";
import { deleteItem } from "../../actions/content";
import { AdminForm, Field, PageTitle, Toggle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

const TYPES: Record<string, string> = { PERCENT: "% de desconto", FIXED: "R$ de desconto", FREE_SHIPPING: "Frete grátis", GIFT: "Brinde (na clínica)", FREE_SESSION: "Sessão grátis (na clínica)" };

export default async function CuponsAdmin() {
  const [coupons, personal] = await Promise.all([db.coupon.findMany({ where: { userId: null }, orderBy: { createdAt: "desc" } }), db.coupon.count({ where: { userId: { not: null } } })]);
  return (
    <>
      <PageTitle title="Cupons e promoções" help={`Cupons gerais da loja. Os ${personal} cupons pessoais (mini game e vales-presente) aparecem em Mini game e na ficha de cada cliente.`} />
      <details className="card mb-6 p-6" open={!coupons.length}>
        <summary className="cursor-pointer font-bold text-brand">+ Novo cupom</summary>
        <div className="mt-4">
          <AdminForm action={saveCoupon.bind(null, null)} submit="Criar cupom">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Código"><input name="code" required placeholder="Ex.: VERAO10" className="input uppercase" /></Field>
              <Field label="Tipo">
                <select name="type" className="input">
                  {Object.entries(TYPES).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field label="Valor" help="% (ex.: 10) ou R$ (ex.: 20,00)"><input name="value" className="input" /></Field>
              <Field label="Descrição"><input name="description" className="input" /></Field>
              <Field label="Compra mínima (R$)"><input name="minOrder" className="input" /></Field>
              <Field label="Limite de usos" help="Vazio = ilimitado"><input name="maxUses" type="number" min={1} className="input" /></Field>
              <Field label="Começa em"><input name="startsAt" type="date" className="input" /></Field>
              <Field label="Termina em"><input name="expiresAt" type="date" className="input" /></Field>
              <div className="self-end"><Toggle name="active" defaultChecked label="Ativo" /></div>
            </div>
          </AdminForm>
        </div>
      </details>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg text-left text-xs text-muted uppercase">
            <tr><th className="p-3">Código</th><th>Tipo</th><th>Valor</th><th>Usos</th><th>Validade</th><th>Status</th><th /></tr>
          </thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={c.id} className="border-t border-line">
                <td className="p-3 font-mono font-bold">{c.code}</td>
                <td>{TYPES[c.type]}</td>
                <td>{c.type === "PERCENT" ? `${c.value}%` : c.type === "FIXED" ? brl(c.value) : "—"}</td>
                <td>{c.usedCount}{c.maxUses ? `/${c.maxUses}` : ""}</td>
                <td>{c.expiresAt ? fmtDate(c.expiresAt) : "—"}</td>
                <td>{c.active ? "Ativo" : "Pausado"}</td>
                <td className="pr-3 text-right">
                  <ConfirmButton onConfirm={deleteItem.bind(null, "coupon", c.id)} confirmText={`Excluir o cupom ${c.code}?`}>Excluir</ConfirmButton>
                </td>
              </tr>
            ))}
            {!coupons.length && (
              <tr><td colSpan={7} className="p-6 text-center text-muted">Nenhum cupom geral ainda.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}
