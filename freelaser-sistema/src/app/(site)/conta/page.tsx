import Link from "next/link";
import { ArrowRight, CalendarDays, Gift, Package, Ticket } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { brl, fmtDateTime, ORDER_STATUS } from "@/lib/format";
import { cashbackBalance, pointsTotal } from "@/lib/rewards";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Minha conta" };

export default async function ContaHome() {
  const u = await requireUser("/conta");
  const now = new Date();
  const [next, credits, coupons, order, cash, points, s] = await Promise.all([
    db.appointment.findFirst({ where: { userId: u.id, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { gt: now } }, orderBy: { startsAt: "asc" }, include: { unit: true, service: true } }),
    db.sessionCredit.findMany({ where: { userId: u.id } }),
    db.coupon.count({ where: { userId: u.id, active: true, usedCount: 0, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] } }),
    db.order.findFirst({ where: { userId: u.id }, orderBy: { createdAt: "desc" } }),
    cashbackBalance(u.id),
    pointsTotal(u.id),
    getSettings(),
  ]);
  const left = credits.reduce((s, c) => s + c.total - c.used, 0);
  const cards = [
    { href: "/conta/agendamentos", Icon: CalendarDays, title: "Próxima sessão", value: next ? fmtDateTime(next.startsAt) : "Nenhuma marcada", sub: next ? `${next.service.name} · ${next.unit.name}` : "Que tal agendar?" },
    { href: "/conta/pacotes", Icon: Gift, title: "Créditos de sessão", value: String(left), sub: "sessões disponíveis" },
    { href: "/conta/cupons", Icon: Ticket, title: "Cupons", value: String(coupons), sub: "prontos para usar" },
    { href: "/conta/pedidos", Icon: Package, title: "Último pedido", value: order ? `#${order.number}` : "—", sub: order ? ORDER_STATUS[order.status] : "Visite a loja" },
  ];
  return (
    <div className="grid gap-6">
      <div className="grid gap-4 sm:grid-cols-2">
        {cards.map(({ href, Icon, title, value, sub }, i) => (
          <Link key={href} href={href} className="card group flex gap-4 p-6 transition-transform hover:-translate-y-1 animate-[fadeUp_.5s_ease_both]" style={{ animationDelay: `${i * 70}ms` }}>
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand transition-transform group-hover:rotate-6">
              <Icon className="size-6" />
            </span>
            <span>
              <span className="block text-sm text-muted">{title}</span>
              <span className="font-heading block text-3xl">{value}</span>
              <span className="text-sm text-muted">{sub}</span>
            </span>
          </Link>
        ))}
      </div>
      {(s.rewards.cashbackEnabled || s.rewards.journeyEnabled) && (
        <div className="card flex flex-wrap items-center justify-between gap-4 border-2 border-dashed border-accent p-6">
          <span>
            <span className="font-heading block text-3xl text-brand">
              {s.rewards.cashbackEnabled ? `${brl(cash)} de ${s.rewards.cashbackName}` : `${points} pontos na Jornada`}
            </span>
            <span className="text-sm text-muted">
              {s.rewards.cashbackEnabled ? `Comprando pelo app da Freelaser, ${s.rewards.cashbackPercent}% volta para você. O saldo é usado só em compras pelo app.` : "Acompanhe seus prêmios no app da Freelaser."}
              {s.rewards.cashbackEnabled && s.rewards.journeyEnabled ? ` Você tem ${points} pontos na Jornada.` : ""}
            </span>
          </span>
        </div>
      )}
      <div className="card flex flex-wrap items-center justify-between gap-4 bg-brand p-6 text-white">
        <p className="font-heading text-3xl">Bora marcar a próxima?</p>
        <Link href="/agendar" className="btn btn-accent">
          Agendar <ArrowRight className="size-4" />
        </Link>
      </div>
    </div>
  );
}
