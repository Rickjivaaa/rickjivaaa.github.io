import Link from "next/link";
import { db } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { deleteItem } from "../actions/content";
import { PageTitle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

const ST: Record<string, string> = { DRAFT: "Rascunho", SCHEDULED: "Agendado", PUBLISHED: "Publicado" };

export default async function BlogAdmin() {
  const [posts, pending] = await Promise.all([
    db.post.findMany({ orderBy: [{ pinned: "desc" }, { publishAt: "desc" }], include: { _count: { select: { likes: true, comments: true } } } }),
    db.comment.count({ where: { status: "PENDING" } }),
  ]);
  return (
    <>
      <PageTitle title="Blog / Feed" help="Publique fotos e vídeos com legenda. Clientes logados curtem e comentam; comentários só aparecem depois da sua aprovação.">
        <div className="flex gap-2">
          <Link href="/admin/blog/comentarios" className="btn btn-ghost text-brand">Comentários {pending > 0 && <span className="rounded-full bg-accent px-2 text-xs text-ink">{pending}</span>}</Link>
          <Link href="/admin/blog/novo" className="btn btn-accent">+ Novo post</Link>
        </div>
      </PageTitle>
      <ul className="grid gap-2">
        {posts.map((p) => {
          const scheduled = p.status !== "DRAFT" && p.publishAt > new Date();
          return (
            <li key={p.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <Link href={`/admin/blog/${p.id}`} className="font-bold hover:text-brand">{p.pinned && "📌 "}{p.title}</Link>
                <p className="text-xs text-muted">
                  {scheduled ? `Agendado para ${fmtDateTime(p.publishAt)}` : ST[p.status]} · {p._count.likes} curtidas · {p._count.comments} comentários
                </p>
              </div>
              <div className="flex gap-4 text-sm">
                {p.status !== "DRAFT" && <Link href={`/blog/${p.slug}`} target="_blank" className="font-bold text-muted">Ver</Link>}
                <Link href={`/admin/blog/${p.id}`} className="font-bold text-brand">Editar</Link>
                <ConfirmButton onConfirm={deleteItem.bind(null, "post", p.id)} confirmText="Excluir este post? (dá para desfazer no Histórico, sem os comentários)">Excluir</ConfirmButton>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
