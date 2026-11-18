import { centsToInput } from "@/lib/admin";
import { saveProduct } from "../../actions/shop";
import { AdminForm, Field, MediaListInput, PageTitle, Toggle } from "@/components/admin/ui";
import { VariantsInput } from "@/components/admin/variants-input";

type P = {
  id: string; name: string; type: string; description: string; priceCents: number; salePriceCents: number | null; stock: number; images: string[]; categoryId: string | null;
  sessions: number | null; bodyAreaSlug: string | null; serviceSlug: string | null; weightGrams: number; active: boolean; featured: boolean;
  variants: { id: string; name: string; priceCents: number | null; stock: number }[];
};

export function ProductForm({ p, cats, areas, services }: { p: P | null; cats: { id: string; name: string }[]; areas: { slug: string; name: string }[]; services: { slug: string; name: string }[] }) {
  return (
    <>
      <PageTitle title={p ? p.name : "Novo produto"} help="Preços em reais (ex.: 89,90). Pacotes geram créditos de sessão na conta do cliente quando o pagamento é confirmado." />
      <AdminForm action={saveProduct.bind(null, p?.id ?? null)}>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <Field label="Nome" wide><input name="name" defaultValue={p?.name} required className="input" /></Field>
          <Field label="Tipo">
            <select name="type" defaultValue={p?.type ?? "PHYSICAL"} className="input">
              <option value="PHYSICAL">Produto físico (com frete)</option>
              <option value="PACKAGE">Pacote de sessões (gera créditos)</option>
              <option value="GIFT_CARD">Vale-presente (gera cupom)</option>
            </select>
          </Field>
          <Field label="Categoria">
            <select name="categoryId" defaultValue={p?.categoryId ?? ""} className="input">
              <option value="">Sem categoria</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label="Descrição" wide><textarea name="description" defaultValue={p?.description} rows={5} className="input" /></Field>
          <Field label="Preço (R$)"><input name="price" defaultValue={centsToInput(p?.priceCents)} required className="input" /></Field>
          <Field label="Preço promocional (R$)" help="Vazio = sem promoção."><input name="salePrice" defaultValue={centsToInput(p?.salePriceCents)} className="input" /></Field>
          <Field label="Estoque" help="Para pacotes e vales use um número alto (ex.: 999)."><input name="stock" type="number" min={0} defaultValue={p?.stock ?? 0} className="input" /></Field>
          <Field label="Peso (gramas)" help="Usado no cálculo do frete."><input name="weightGrams" type="number" min={1} defaultValue={p?.weightGrams ?? 300} className="input" /></Field>
          <Field label="Sessões no pacote" help="Só para pacotes."><input name="sessions" type="number" min={1} defaultValue={p?.sessions ?? ""} className="input" /></Field>
          <Field label="Serviço do pacote" help="Depilação usa a área ao lado. Estética: escolha o serviço.">
            <select name="serviceSlug" defaultValue={p?.serviceSlug ?? ""} className="input">
              <option value="">Depilação a laser</option>
              {services.map((s) => <option key={s.slug} value={s.slug}>{s.name}</option>)}
            </select>
          </Field>
          <Field label="Área do pacote (depilação)" help="Só para pacotes de depilação.">
            <select name="bodyAreaSlug" defaultValue={p?.bodyAreaSlug ?? ""} className="input">
              <option value="">Qualquer área</option>
              {areas.map((a) => <option key={a.slug} value={a.slug}>{a.name}</option>)}
            </select>
          </Field>
          <div className="flex flex-wrap gap-6 sm:col-span-2">
            <Toggle name="active" defaultChecked={p?.active ?? true} label="Visível na loja" />
            <Toggle name="featured" defaultChecked={p?.featured} label="Destaque" />
          </div>
        </section>
        <section className="card p-6">
          <h2 className="mb-3 text-2xl">Fotos</h2>
          <MediaListInput name="images" defaultValue={(p?.images ?? []).map((url) => ({ type: "image", url }))} />
        </section>
        <section className="card p-6">
          <h2 className="mb-3 text-2xl">Opções (variações)</h2>
          <VariantsInput name="variants" defaultValue={(p?.variants ?? []).map((v) => ({ id: v.id, name: v.name, price: centsToInput(v.priceCents), stock: String(v.stock) }))} />
        </section>
      </AdminForm>
    </>
  );
}
