import Link from "next/link";
import { db } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { moderateComment } from "../../actions/ops";
import { PageTitle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

export const dynamic = "force-dynamic";

export default async function Comentarios({ searchParams }: { searchParams: Promise<{ ver?: string }> }) {
  const { ver } = await searchParams;
  const status = ver === "aprovados" ? "APPROVED" : ver === "recusados" ? "REJECTED" : "PENDING";
  const list = await db.comment.findMany({ where: { status }, orderBy: { createdAt: "desc" }, take: 100, include: { user: true, post: true, _count: { select: { reports: true } } } });
  return (
    <>
      <PageTitle title="Comentários" help="Aprove para aparecer no site. Comentários com 3 denúncias voltam automaticamente para esta fila." />
      <div className="mb-4 flex gap-2">
        {[["", "Aguardando"], ["aprovados", "Aprovados"], ["recusados", "Recusados"]].map(([k, l]) => (
          <Link key={k} href={`/admin/blog/comentarios${k ? `?ver=${k}` : ""}`} className={`rounded-full px-4 py-2 text-sm font-bold ${(ver ?? "") === k ? "bg-brand text-white" : "bg-white"}`}>{l}</Link>
        ))}
      </div>
      <ul className="grid gap-2">
        {list.map((c) => (
          <li key={c.id} className="card p-4">
            <p className="text-xs text-muted">{c.user.name} em “{c.post.title}” · {fmtDateTime(c.createdAt)} {c._count.reports > 0 && <b className="text-red-700">· {c._count.reports} denúncia(s)</b>}</p>
            <p className="my-2">{c.text}</p>
            <div className="flex gap-4">
              {status !== "APPROVED" && <ConfirmButton onConfirm={moderateComment.bind(null, c.id, "APPROVED")} confirmText="Aprovar este comentário?" className="text-sm font-bold text-green-700">Aprovar</ConfirmButton>}
              {status !== "REJECTED" && <ConfirmButton onConfirm={moderateComment.bind(null, c.id, "REJECTED")} confirmText="Recusar este comentário?">Recusar</ConfirmButton>}
            </div>
          </li>
        ))}
        {!list.length && <li className="text-sm text-muted">Nada por aqui.</li>}
      </ul>
    </>
  );
}
