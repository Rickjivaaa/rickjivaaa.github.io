import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { saveFaq } from "../../../actions/content";
import { AdminForm, Field, PageTitle, Toggle } from "@/components/admin/ui";

export default async function FaqEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const f = await db.faq.findUnique({ where: { id } });
  if (!f) notFound();
  return (
    <>
      <Link href="/admin/paginas" className="mb-4 inline-flex items-center gap-1 text-sm font-bold text-brand"><ArrowLeft className="size-4" /> Voltar</Link>
      <PageTitle title="Editar pergunta" />
      <AdminForm action={saveFaq.bind(null, f.id)}>
        <section className="card grid gap-5 p-6">
          <Field label="Pergunta"><input name="question" defaultValue={f.question} required className="input" /></Field>
          <Field label="Resposta"><textarea name="answer" defaultValue={f.answer} required rows={4} className="input" /></Field>
          <Toggle name="active" defaultChecked={f.active} label="Mostrar no site" />
        </section>
      </AdminForm>
    </>
  );
}
