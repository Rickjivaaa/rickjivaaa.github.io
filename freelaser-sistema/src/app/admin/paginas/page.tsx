import Link from "next/link";
import { Pencil } from "lucide-react";
import { db } from "@/lib/db";
import { deleteItem, reorderFaq, saveFaq, saveSectionOrder, saveTestimonial } from "../actions/content";
import { AdminForm, Field, PageTitle, SortableList, Toggle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

export default async function PaginasPage() {
  const [sections, faqs, testimonials] = await Promise.all([
    db.homeSection.findMany({ orderBy: { order: "asc" } }),
    db.faq.findMany({ orderBy: { order: "asc" } }),
    db.testimonial.findMany({ orderBy: { order: "asc" } }),
  ]);
  return (
    <>
      <PageTitle title="Páginas e textos" help="Arraste as seções da página inicial para mudar a ordem, desmarque para esconder e clique no lápis para editar textos e imagens." />

      <Link href="/admin/paginas/outras" className="card mb-10 flex flex-wrap items-center justify-between gap-3 border-2 border-dashed border-brand/30 p-6 transition hover:-translate-y-0.5">
        <span>
          <span className="block text-xl font-bold text-brand">Outras páginas, menu, rodapé e login</span>
          <span className="text-sm text-muted">Títulos, frases e imagem do topo de Serviços, Unidades, Loja, Blog, Fale conosco e Agendamento; nomes do menu; rodapé; telas de login e cadastro.</span>
        </span>
        <span className="inline-flex items-center gap-1 text-sm font-bold text-brand"><Pencil className="size-4" /> Editar</span>
      </Link>

      <h2 className="mb-3 text-3xl">Página inicial</h2>
      <AdminForm action={saveSectionOrder} submit="Salvar ordem e visibilidade">
        <SortableList
          items={sections.map((s) => ({
            id: s.id,
            node: (
            <div className="flex items-center justify-between gap-3">
              <label className="flex items-center gap-3 font-semibold">
                <input type="checkbox" name="visible" value={s.id} defaultChecked={s.visible} className="size-5 accent-[var(--brand)]" aria-label={`Mostrar ${s.label}`} />
                {s.label}
              </label>
              <Link href={`/admin/paginas/${s.id}`} className="inline-flex items-center gap-1 text-sm font-bold text-brand"><Pencil className="size-4" /> Editar</Link>
            </div>
            ),
          }))}
        />
      </AdminForm>

      <h2 className="mt-12 mb-3 text-3xl">Perguntas frequentes</h2>
      <AdminForm action={reorderFaq} submit="Salvar ordem">
        <SortableList
          items={faqs.map((f) => ({
            id: f.id,
            node: (
            <div className="flex items-center justify-between gap-3">
              <span className={`font-semibold ${f.active ? "" : "text-muted line-through"}`}>{f.question}</span>
              <span className="flex shrink-0 gap-3">
                <Link href={`/admin/paginas/faq/${f.id}`} className="text-sm font-bold text-brand">Editar</Link>
                <ConfirmButton onConfirm={deleteItem.bind(null, "faq", f.id)} confirmText="Excluir esta pergunta?">Excluir</ConfirmButton>
              </span>
            </div>
            ),
          }))}
        />
      </AdminForm>
      <details className="card mt-4 p-6">
        <summary className="cursor-pointer font-bold text-brand">+ Nova pergunta</summary>
        <div className="mt-4">
          <AdminForm action={saveFaq.bind(null, null)} submit="Adicionar">
            <Field label="Pergunta"><input name="question" required className="input" /></Field>
            <Field label="Resposta"><textarea name="answer" required rows={3} className="input" /></Field>
            <Toggle name="active" defaultChecked label="Mostrar no site" />
          </AdminForm>
        </div>
      </details>

      <h2 className="mt-12 mb-3 text-3xl">Depoimentos</h2>
      <p className="mb-3 text-sm text-muted">Publique apenas depoimentos reais, com autorização da cliente. A seção só aparece na home se estiver visível e houver depoimentos ativos.</p>
      <ul className="grid gap-2">
        {testimonials.map((t) => (
          <li key={t.id} className="card p-4">
            <AdminForm action={saveTestimonial.bind(null, t.id)}>
              <div className="grid gap-3 sm:grid-cols-[200px_1fr]">
                <input name="name" defaultValue={t.name} className="input" aria-label="Nome" />
                <textarea name="text" defaultValue={t.text} rows={2} className="input" aria-label="Texto" />
              </div>
              <div className="flex items-center gap-6">
                <Toggle name="active" defaultChecked={t.active} label="Ativo" />
                <ConfirmButton onConfirm={deleteItem.bind(null, "testimonial", t.id)} confirmText="Excluir este depoimento?">Excluir</ConfirmButton>
              </div>
            </AdminForm>
          </li>
        ))}
      </ul>
      <details className="card mt-4 p-6">
        <summary className="cursor-pointer font-bold text-brand">+ Novo depoimento</summary>
        <div className="mt-4">
          <AdminForm action={saveTestimonial.bind(null, null)} submit="Adicionar">
            <Field label="Nome (como deve aparecer)"><input name="name" required className="input" /></Field>
            <Field label="Depoimento"><textarea name="text" required rows={3} className="input" /></Field>
            <Toggle name="active" defaultChecked label="Mostrar no site" />
          </AdminForm>
        </div>
      </details>
    </>
  );
}
