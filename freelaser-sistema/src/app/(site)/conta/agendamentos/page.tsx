import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { APPT_STATUS, fmtDateTime } from "@/lib/format";
import { canChange } from "@/lib/slots";
import { cancelAppointmentAction } from "@/app/actions/booking";
import { ConfirmButton } from "@/components/forms";

export const metadata = { title: "Meus agendamentos" };

export default async function AgendamentosPage() {
  const u = await requireUser("/conta/agendamentos");
  const s = await getSettings();
  const all = await db.appointment.findMany({ where: { userId: u.id }, orderBy: { startsAt: "desc" }, include: { unit: true, service: true, areas: { include: { area: true } } } });
  const now = new Date();
  const upcoming = all.filter((a) => a.startsAt > now && (a.status === "PENDING" || a.status === "CONFIRMED")).reverse();
  const history = all.filter((a) => !upcoming.includes(a));

  const row = (a: (typeof all)[number], active: boolean) => (
    <li key={a.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
      <div>
        <p className="font-heading text-2xl">{fmtDateTime(a.startsAt)}</p>
        <p className="text-sm">
          {a.service.name}
          {a.areas.length ? ` — ${a.areas.map((x) => x.area.name).join(", ")}` : ""}
        </p>
        <p className="text-sm text-muted">{a.unit.name}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${a.status === "CONFIRMED" ? "bg-green-100 text-green-800" : a.status === "CANCELED" ? "bg-gray-100 text-gray-600" : "bg-accent-soft"}`}>{APPT_STATUS[a.status]}</span>
        {active &&
          (canChange(a.startsAt, now, s.booking.cancelMinHours) ? (
            <>
              <Link href={`/agendar?remarcar=${a.id}`} className="text-sm font-bold text-brand hover:underline">
                Remarcar
              </Link>
              <ConfirmButton onConfirm={cancelAppointmentAction.bind(null, a.id)} confirmText="Cancelar este agendamento?">
                Cancelar
              </ConfirmButton>
            </>
          ) : (
            <span className="text-xs text-muted">Alterações com menos de {s.booking.cancelMinHours}h: fale pelo WhatsApp</span>
          ))}
        <a href={`/api/agendamentos/${a.id}/ics`} className="text-sm font-semibold text-muted hover:text-brand">
          Calendário (.ics)
        </a>
      </div>
    </li>
  );

  return (
    <div className="grid gap-8">
      <section>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-3xl">Próximos</h2>
          <div className="flex flex-wrap gap-2">
            <Link href="/avaliacao" className="btn btn-ghost !py-2 text-sm text-brand">
              Avaliação grátis
            </Link>
            <Link href="/agendar" className="btn btn-accent !py-2 text-sm">
              Agendar sessões do pacote
            </Link>
          </div>
        </div>
        {upcoming.length ? <ul className="grid gap-3">{upcoming.map((a) => row(a, true))}</ul> : <p className="card p-6 text-muted">Nenhum agendamento futuro.</p>}
      </section>
      <section>
        <h2 className="mb-4 text-3xl">Histórico</h2>
        {history.length ? <ul className="grid gap-3">{history.map((a) => row(a, false))}</ul> : <p className="card p-6 text-muted">Ainda não há histórico.</p>}
      </section>
    </div>
  );
}
