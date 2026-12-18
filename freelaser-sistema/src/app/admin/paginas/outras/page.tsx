import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getSettings } from "@/lib/settings";
import { PAGE_TEXT_GROUPS, pageText } from "@/lib/page-texts";
import { savePageTexts } from "../../actions/content";
import { AdminForm, Field, ImageInput, PageTitle } from "@/components/admin/ui";

export default async function OutrasPaginasPage() {
  const s = await getSettings();
  return (
    <>
      <Link href="/admin/paginas" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-brand"><ArrowLeft className="size-4" /> Voltar</Link>
      <PageTitle
        title="Outras páginas"
        help="Textos e imagens das páginas internas, do menu, do rodapé e das telas de login. Abra um grupo, edite e salve. Um texto apagado volta ao padrão; uma imagem removida some do site."
      />
      <div className="grid gap-4">
        {PAGE_TEXT_GROUPS.map((g) => (
          <details key={g.id} id={g.id} className="card p-6">
            <summary className="cursor-pointer text-xl font-bold text-brand">{g.label}</summary>
            {g.help && <p className="mt-3 text-sm text-muted">{g.help}</p>}
            <div className="mt-5">
              <AdminForm action={savePageTexts.bind(null, g.id)}>
                {g.fields.map((f) => {
                  const v = pageText(s.pages, f.key);
                  if (f.key.endsWith("_image")) return <ImageInput key={f.key} name={f.key} label={f.label} defaultValue={v} />;
                  return (
                    <Field key={f.key} label={f.label} help={v !== f.value ? `Padrão: ${f.value}` : undefined}>
                      {f.long ? <textarea name={f.key} defaultValue={v} rows={f.key === "entrar_benefits" ? 5 : 3} className="input" /> : <input name={f.key} defaultValue={v} className="input" />}
                    </Field>
                  );
                })}
              </AdminForm>
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
