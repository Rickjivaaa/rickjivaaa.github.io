import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { saveSection } from "../../actions/content";
import { AdminForm, Field, ImageInput, ItemsInput, MediaListInput, PageTitle, StringListInput } from "@/components/admin/ui";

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
  city: "Rótulo à direita (abertura)",
  endTitle: "Frase do fim do túnel",
  image1: "Imagem 1",
  image2: "Imagem 2",
  image3: "Imagem 3",
  rodape: "Nota de rodapé",
  gallery: "Fotos das paredes do túnel",
  caseCta: "Texto do botão de cada destaque",
};
const HELP: Record<string, string> = {
  hero: "Os 4 destaques do túnel são os 4 primeiros serviços (menos a avaliação grátis), com nome, resumo e imagem cadastrados em Serviços. Título e subtítulo são as duas linhas da frase do centro; o selo vira o rótulo \"Role para entrar\". As fotos das paredes ficam no campo de galeria abaixo; as fotos dos destaques, em Serviços.",
  manifesto: "No texto, {1:palavra} e {2:palavra} viram as imagens 1 e 2 dentro da linha. Uma palavra entre [colchetes] liga uma nota da margem àquela linha, na ordem dos itens (só o título do item aparece).",
  metodo: "Os 4 itens são as etapas (título e frase). As imagens 1, 2 e 3 vão nos quadros 1, 3 e 4; o quadro 2 é o \"f\" da marca desenhado em código.",
  indice: "A lista vem das áreas do corpo cadastradas no painel (Áreas). A foto de cada linha é a da área (Admin › Áreas). Aqui você muda o título, a frase do rodapé e o link de cada linha.",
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
      {HELP[s.key] && <p className="card mb-4 p-4 text-sm text-muted">{HELP[s.key]}</p>}
      <AdminForm action={saveSection.bind(null, s.id)}>
        <section className="card grid gap-5 p-6">
          {Object.entries(data).map(([k, v]) => {
            const label = (s.key === "hero" && k === "kicker" ? "Rótulo à esquerda (abertura)" : s.key === "hero" && k === "title" ? "Frase do centro, 1ª linha" : s.key === "hero" && k === "subtitle" ? "Frase do centro, 2ª linha" : undefined) ?? LABELS[k] ?? k;
            if (k === "gallery")
              return (
                <Field key={k} label={label} help="Envie, remova ou reordene. Funcionam melhor entre 15 e 30 fotos, de preferência sem texto escrito por cima.">
                  <MediaListInput name={`d_${k}`} defaultValue={Array.isArray(v) ? (v as { type: string; url: string }[]) : []} />
                </Field>
              );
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
