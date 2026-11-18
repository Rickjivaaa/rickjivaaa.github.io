import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";

export const metadata = { title: "Pacotes e créditos" };

export default async function PacotesPage() {
  const u = await requireUser("/conta/pacotes");
  const credits = await db.sessionCredit.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" } });
  if (!credits.length)
    return (
      <p className="card p-6 text-muted">
        Você ainda não tem pacotes.{" "}
        <Link href="/loja" className="font-bold text-brand">
          Ver pacotes na loja
        </Link>
      </p>
    );
  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {credits.map((c) => {
        const left = c.total - c.used;
        return (
          <li key={c.id} className="card p-6">
            <p className="font-heading text-2xl">{c.label}</p>
            <div className="mt-4 h-3 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={c.total} aria-valuenow={c.used} aria-label="Sessões usadas">
              <div className="h-full rounded-full bg-accent transition-all duration-700" style={{ width: `${(c.used / c.total) * 100}%` }} />
            </div>
            <p className="mt-2 text-sm">
              <b>{left}</b> de {c.total} sessões disponíveis
              {c.expiresAt ? ` · válido até ${fmtDate(c.expiresAt)}` : ""}
            </p>
            {left > 0 && (
              <Link href={`/agendar?credito=${c.id}`} className="btn btn-brand mt-4 !py-2 text-sm">
                Agendar sessão ({left} {left === 1 ? "restante" : "restantes"})
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
