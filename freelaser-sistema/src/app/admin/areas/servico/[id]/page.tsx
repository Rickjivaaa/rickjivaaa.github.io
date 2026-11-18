import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { saveService } from "../../../actions/catalog";
import { AdminForm, Field, ImageInput, PageTitle, Toggle } from "@/components/admin/ui";

export default async function EditService({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await db.service.findUnique({ where: { id } });
  if (!s) notFound();
  return (
    <>
      <PageTitle title={`Serviço: ${s.name}`} />
      <AdminForm action={saveService.bind(null, s.id)}>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <Field label="Nome" wide><input name="name" defaultValue={s.name} className="input" /></Field>
          <Field label="Resumo (cartões)" wide><textarea name="summary" defaultValue={s.summary} rows={2} className="input" /></Field>
          <Field label="Descrição completa" wide><textarea name="description" defaultValue={s.description} rows={5} className="input" /></Field>
          <Field label="Duração (minutos)"><input name="durationMin" type="number" min={5} defaultValue={s.durationMin} className="input" /></Field>
          <Field label="Para quem">
            <select name="gender" defaultValue={s.gender} className="input">
              <option value="BOTH">Todos</option><option value="FEMALE">Mulheres</option><option value="MALE">Homens</option>
            </select>
          </Field>
          <ImageInput name="image" defaultValue={s.image} />
          <Toggle name="active" defaultChecked={s.active} label="Mostrar no site" />
        </section>
      </AdminForm>
    </>
  );
}
