import { centsToInput } from "@/lib/admin";
import { GROUP_LABEL } from "@/lib/format";
import { saveArea } from "../actions/catalog";
import { AdminForm, Field, ImageInput, PageTitle, Toggle } from "@/components/admin/ui";
import { RegionPicker } from "@/components/admin/region-picker";

type Area = { id: string; name: string; description: string; gender: string; group: string; svgRegions: string[]; avgSessions: string | null; priceCents: number | null; durationMin: number; active: boolean; productId: string | null; image?: string | null };

export function AreaForm({ area, products }: { area: Area | null; products: { id: string; name: string }[] }) {
  return (
    <>
      <PageTitle title={area ? `Área: ${area.name}` : "Nova área"} help="Defina quem pode fazer (mulher, homem ou ambos), o preço e onde fica no desenho." />
      <AdminForm action={saveArea.bind(null, area?.id ?? null)}>
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="card grid content-start gap-5 p-6 sm:grid-cols-2">
            <Field label="Nome" wide><input name="name" defaultValue={area?.name} required className="input" /></Field>
            <Field label="Descrição curta" wide><textarea name="description" defaultValue={area?.description} rows={2} className="input" /></Field>
            <Field label="Atende">
              <select name="gender" defaultValue={area?.gender ?? "BOTH"} className="input">
                <option value="BOTH">Mulheres e homens</option>
                <option value="FEMALE">Só mulheres</option>
                <option value="MALE">Só homens</option>
              </select>
            </Field>
            <Field label="Grupo na lista">
              <select name="group" defaultValue={area?.group ?? "TRONCO"} className="input">
                {Object.entries(GROUP_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </Field>
            <Field label="Sessões (média)" help="Ex.: 8 a 10"><input name="avgSessions" defaultValue={area?.avgSessions ?? ""} placeholder="[PREENCHER]" className="input" /></Field>
            <Field label="Preço por sessão (R$)"><input name="price" defaultValue={centsToInput(area?.priceCents)} placeholder="[PREENCHER]" className="input" /></Field>
            <Field label="Duração (minutos)" help="Usado para calcular a agenda."><input name="durationMin" type="number" min={5} defaultValue={area?.durationMin ?? 20} className="input" /></Field>
            <Field label="Pacote na loja (botão “Ver pacote”)">
              <select name="productId" defaultValue={area?.productId ?? ""} className="input">
                <option value="">— Loja em geral —</option>
                {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </select>
            </Field>
            <div className="sm:col-span-2"><ImageInput name="image" label="Foto (aparece no índice de áreas da página inicial)" defaultValue={area?.image ?? ""} /></div>
            <div className="sm:col-span-2"><Toggle name="active" defaultChecked={area?.active ?? true} label="Mostrar no site" /></div>
          </section>
          <section className="card p-6">
            <h2 className="mb-3 text-2xl">Onde fica no desenho</h2>
            <RegionPicker name="svgRegions" defaultValue={area?.svgRegions ?? []} />
          </section>
        </div>
      </AdminForm>
    </>
  );
}
