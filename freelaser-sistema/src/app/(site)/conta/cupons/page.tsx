import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { CopyButton } from "@/components/forms";

export const metadata = { title: "Cupons e prêmios" };

export default async function CuponsPage() {
  const u = await requireUser("/conta/cupons");
  const [coupons, play] = await Promise.all([
    db.coupon.findMany({ where: { userId: u.id }, orderBy: { createdAt: "desc" } }),
    db.gamePlay.findUnique({ where: { userId: u.id }, include: { prize: true } }),
  ]);
  const now = new Date();
  return (
    <div className="grid gap-6">
      {play && (
        <div className="card bg-brand-soft p-6">
          <p className="text-sm font-bold text-brand">Raspe e ganhe</p>
          <p className="font-heading text-3xl">{play.prize ? play.prize.name : "Você já participou"}</p>
          <p className="text-sm text-muted">Jogado em {fmtDate(play.createdAt)}</p>
        </div>
      )}
      {!coupons.length ? (
        <p className="card p-6 text-muted">Nenhum cupom por aqui ainda.</p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {coupons.map((c) => {
            const expired = !!c.expiresAt && c.expiresAt < now;
            const used = c.maxUses != null && c.usedCount >= c.maxUses;
            const ok = c.active && !expired && !used;
            const shop = c.type === "PERCENT" || c.type === "FIXED" || c.type === "FREE_SHIPPING";
            return (
              <li key={c.id} className={`card relative overflow-hidden p-6 ${ok ? "" : "opacity-60"}`}>
                <p className="font-heading text-3xl text-brand">{c.code}</p>
                <p className="mt-1 text-sm">{c.description}</p>
                {c.rules && <p className="mt-1 text-xs text-muted">{c.rules}</p>}
                <p className="mt-2 text-xs text-muted">{used ? "Já utilizado" : expired ? "Expirado" : c.expiresAt ? `Válido até ${fmtDate(c.expiresAt)}` : "Sem validade"}</p>
                {ok && (
                  <div className="mt-4 flex gap-2">
                    <CopyButton text={c.code} />
                    <Link href={shop ? `/carrinho?cupom=${c.code}` : "/agendar"} className="rounded-full bg-accent px-3 py-1.5 text-xs font-bold">
                      {shop ? "Usar no carrinho" : "Usar na clínica"}
                    </Link>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
