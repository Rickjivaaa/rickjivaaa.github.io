import Link from "next/link";
import { db } from "@/lib/db";
import { brl, GENDER_LABEL } from "@/lib/format";
import { reorderAreas } from "../actions/catalog";
import { AdminForm, PageTitle, SortableList } from "@/components/admin/ui";

export default async function AreasPage() {
  const [areas, services] = await Promise.all([db.bodyArea.findMany({ orderBy: { order: "asc" } }), db.service.findMany({ orderBy: { order: "asc" } })]);
  const flagged = areas.filter((a) => ["seios", "areolas", "intermamas"].includes(a.slug) && a.gender === "FEMALE");
  return (
    <>
      <PageTitle title="Mapa do corpo / Áreas" help="Arraste para mudar a ordem no site. Clique em uma área para editar nome, preço, gênero e a região no desenho.">
        <Link href="/admin/areas/nova" className="btn btn-accent">+ Nova área</Link>
      </PageTitle>
      {flagged.length > 0 && (
        <p className="mb-6 rounded-2xl bg-accent-soft p-4 text-sm">
          <b>Confirme:</b> {flagged.map((a) => a.name).join(", ")} foram cadastradas como “só mulheres” por padrão. Ajuste se a clínica também atende homens nessas áreas.
        </p>
      )}
      <AdminForm action={reorderAreas} submit="Salvar ordem">
        <SortableList
          items={areas.map((a) => ({
            id: a.id,
            node: (
              <Link href={`/admin/areas/${a.id}`} className="flex flex-wrap items-center justify-between gap-2 hover:text-brand">
                <span className={`font-semibold ${a.active ? "" : "text-muted line-through"}`}>{a.name}</span>
                <span className="text-xs text-muted">{GENDER_LABEL[a.gender]} · {a.avgSessions ?? "[sessões]"} · {brl(a.priceCents)} · {a.svgRegions.length} região(ões)</span>
              </Link>
            ),
          }))}
        />
      </AdminForm>
      <h2 className="mt-12 mb-3 text-3xl">Serviços</h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {services.map((s) => (
          <li key={s.id}>
            <Link href={`/admin/areas/servico/${s.id}`} className="card block p-4 hover:text-brand">
              <b>{s.name}</b> <span className="text-xs text-muted">· {s.durationMin} min {s.active ? "" : "· oculto"}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
