import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { saveSection } from "../../actions/content";
import { AdminForm, Field, ImageInput, ItemsInput, PageTitle, StringListInput } from "@/components/admin/ui";

const LABELS: Record<string, string> = {
  kicker: "Selo acima do título",
  title: "Título",
  subtitle: "Subtítulo",
  text: "Texto",
  ctaLabel: "Texto do botão",
  ctaHref: "Link do botão",
  secondaryLabel: "Texto do 2º botão",
  secondaryHref: "Link do 2º botão",
  image: "Imagem",
  items: "Itens",
};

export default async function SectionEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await db.homeSection.findUnique({ where: { id } });
  if (!s) notFound();
  const data = (s.data ?? {}) as Record<string, unknown>;
  return (
    <>
      <Link href="/admin/paginas" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-brand"><ArrowLeft className="size-4" /> Voltar</Link>
      <PageTitle title={s.label} help="Edite e salve. Para ver o resultado, abra o site em outra aba." />
      <AdminForm action={saveSection.bind(null, s.id)}>
        <section className="card grid gap-5 p-6">
          {Object.entries(data).map(([k, v]) => {
            const label = LABELS[k] ?? k;
            if (k.toLowerCase().includes("image")) return <ImageInput key={k} name={`d_${k}`} label={label} defaultValue={String(v ?? "")} />;
            if (Array.isArray(v)) {
              return (
                <Field key={k} label={label}>
                  {typeof v[0] === "object" ? <ItemsInput name={`d_${k}`} defaultValue={v as { title: string; text: string }[]} /> : <StringListInput name={`d_${k}`} defaultValue={v as string[]} />}
                </Field>
              );
            }
            const str = String(v ?? "");
            return (
              <Field key={k} label={label} help={k.endsWith("Href") ? "Ex.: /agendar ou https://…" : undefined}>
                {str.length > 70 || k === "text" || k === "subtitle" ? <textarea name={`d_${k}`} defaultValue={str} rows={3} className="input" /> : <input name={`d_${k}`} defaultValue={str} className="input" />}
              </Field>
            );
          })}
          {["servicos", "unidades", "blog", "faq", "depoimentos"].includes(s.key) && (
            <p className="text-sm text-muted">O conteúdo desta seção vem de outra parte do painel (Serviços, Unidades, Blog, Perguntas ou Depoimentos). Aqui você muda só o título.</p>
          )}
        </section>
      </AdminForm>
    </>
  );
}
