import { db } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { restoreItem } from "../actions/content";
import { PageTitle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

export const dynamic = "force-dynamic";

export default async function Historico() {
  const logs = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 200 });
  const users = await db.user.findMany({ where: { id: { in: [...new Set(logs.map((l) => l.userId).filter((x): x is string => !!x))] } }, select: { id: true, name: true } });
  const name = new Map(users.map((u) => [u.id, u.name]));
  return (
    <>
      <PageTitle title="Histórico de alterações" help="Tudo o que foi feito no painel. Itens excluídos podem ser restaurados." />
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-bg text-left text-xs text-muted uppercase"><tr><th className="p-3">Quando</th><th>Quem</th><th>Ação</th><th>O quê</th><th /></tr></thead>
          <tbody>
            {logs.map((l) => {
              const restorable = l.action === "excluir" && !!(l.data as { snapshot?: unknown } | null)?.snapshot;
              return (
                <tr key={l.id} className="border-t border-line">
                  <td className="p-3 whitespace-nowrap">{fmtDateTime(l.createdAt)}</td>
                  <td>{l.userId ? (name.get(l.userId) ?? "—") : "sistema"}</td>
                  <td className="font-semibold">{l.action}</td>
                  <td>{l.entity}</td>
                  <td className="pr-3 text-right">{restorable && <ConfirmButton onConfirm={restoreItem.bind(null, l.id)} confirmText="Restaurar este item?" className="text-sm font-bold text-brand">Desfazer</ConfirmButton>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
