import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { APPT_STATUS } from "@/lib/format";
import { localDate, localTime, toUtc } from "@/lib/slots";
import { todayLocal } from "@/lib/booking";
import { formatPhone } from "@/lib/cpf";
import { AdminForm, PageTitle } from "@/components/admin/ui";
import { rescheduleAppointment } from "../actions/ops";
import { ApptActions } from "./appt-actions";

export const dynamic = "force-dynamic";

const WD = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const COLORS: Record<string, string> = { PENDING: "border-l-accent", CONFIRMED: "border-l-green-600", DONE: "border-l-brand", CANCELED: "border-l-gray-300 opacity-50", NO_SHOW: "border-l-gray-500 opacity-70" };

function addDays(date: string, n: number) {
  return localDate(new Date(toUtc(date, "12:00").getTime() + n * 864e5));
}

export default async function AgendaAdmin({ searchParams }: { searchParams: Promise<{ data?: string; ver?: string; unidade?: string }> }) {
  const sp = await searchParams;
  const view = sp.ver === "semana" ? "semana" : "dia";
  const date = sp.data && /^\d{4}-\d{2}-\d{2}$/.test(sp.data) ? sp.data : todayLocal();
  // semana começa na segunda-feira
  const wd = new Date(toUtc(date, "12:00")).getUTCDay();
  const start = view === "semana" ? addDays(date, -((wd + 6) % 7)) : date;
  const days = view === "semana" ? Array.from({ length: 7 }, (_, i) => addDays(start, i)) : [date];
  const from = toUtc(days[0], "00:00");
  const to = toUtc(addDays(days.at(-1)!, 1), "00:00");

  const units = await db.unit.findMany({ orderBy: { order: "asc" } });
  const unit = units.find((u) => u.slug === sp.unidade);
  const appts = await db.appointment.findMany({
    where: { startsAt: { gte: from, lt: to }, ...(unit ? { unitId: unit.id } : {}) },
    orderBy: { startsAt: "asc" },
    include: { unit: true, service: true, user: true, lead: true, areas: { include: { area: true } } },
  });

  const q = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams(Object.entries({ data: date, ver: view, unidade: sp.unidade, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/admin/agendamentos?${p}`;
  };
  const step = view === "semana" ? 7 : 1;

  return (
    <>
      <PageTitle title="Agendamentos" help="Veja por dia ou semana e filtre por unidade. Use os botões em cada horário para confirmar, concluir, marcar falta ou cancelar." />
      <div className="mb-6 flex flex-wrap items-center gap-2">
        <Link href={q({ data: addDays(date, -step) })} className="grid size-10 place-items-center rounded-full bg-white shadow-sm" aria-label="Anterior"><ChevronLeft /></Link>
        <Link href={q({ data: todayLocal() })} className="rounded-full bg-white px-4 py-2 text-sm font-bold shadow-sm">Hoje</Link>
        <Link href={q({ data: addDays(date, step) })} className="grid size-10 place-items-center rounded-full bg-white shadow-sm" aria-label="Próximo"><ChevronRight /></Link>
        <form className="flex items-center gap-2">
          <input type="hidden" name="ver" value={view} />
          {sp.unidade && <input type="hidden" name="unidade" value={sp.unidade} />}
          <input type="date" name="data" defaultValue={date} className="input !w-auto !py-2" aria-label="Ir para data" />
          <button className="rounded-full bg-white px-4 py-2 text-sm font-bold shadow-sm">Ir</button>
        </form>
        <div className="ml-auto flex rounded-full bg-white p-1 shadow-sm">
          {(["dia", "semana"] as const).map((v) => (
            <Link key={v} href={q({ ver: v })} className={`rounded-full px-4 py-1.5 text-sm font-bold ${view === v ? "bg-brand text-white" : ""}`}>{v === "dia" ? "Dia" : "Semana"}</Link>
          ))}
        </div>
      </div>
      <div className="mb-6 flex flex-wrap gap-2">
        <Link href={q({ unidade: undefined })} className={`rounded-full px-4 py-2 text-sm font-bold ${!unit ? "bg-brand text-white" : "bg-white"}`}>Todas</Link>
        {units.map((u) => (
          <Link key={u.id} href={q({ unidade: u.slug })} className={`rounded-full px-4 py-2 text-sm font-bold ${unit?.id === u.id ? "bg-brand text-white" : "bg-white"}`}>{u.name}</Link>
        ))}
      </div>

      <div className={`grid gap-3 ${view === "semana" ? "md:grid-cols-7" : ""}`}>
        {days.map((d) => {
          const list = appts.filter((a) => localDate(a.startsAt) === d);
          const w = new Date(toUtc(d, "12:00")).getUTCDay();
          return (
            <section key={d} className={`rounded-3xl p-3 ${d === todayLocal() ? "bg-brand-soft" : "bg-white/60"}`}>
              <h2 className="mb-2 text-xl">{WD[w]} {d.slice(8)}/{d.slice(5, 7)} <span className="text-sm text-muted">({list.filter((a) => a.status !== "CANCELED").length})</span></h2>
              <ul className="grid gap-2">
                {list.map((a) => (
                  <li key={a.id} className={`rounded-2xl border-l-4 bg-white p-3 text-sm shadow-sm ${COLORS[a.status]}`}>
                    <p className="font-bold">{localTime(a.startsAt)}–{localTime(a.endsAt)} · {a.user?.name ?? a.lead?.name}</p>
                    <p className="text-xs text-muted">
                      {a.service.name}
                      {a.areas.length ? `: ${a.areas.map((x) => x.area.name).join(", ")}` : ""}
                      {!unit && ` · ${a.unit.name}`}
                    </p>
                    <p className="text-xs">{formatPhone(a.user?.phone ?? a.lead?.phone ?? "")} · <b>{APPT_STATUS[a.status]}</b>{a.creditId ? " · crédito" : ""}</p>
                    {a.notes && <p className="mt-1 text-xs italic">{a.notes}</p>}
                    <ApptActions id={a.id} status={a.status} />
                    {(a.status === "PENDING" || a.status === "CONFIRMED") && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-xs font-bold text-brand">Remarcar</summary>
                        <AdminForm action={rescheduleAppointment.bind(null, a.id)} submit="Salvar novo horário">
                          <input type="datetime-local" name="startsAt" required className="input !py-1.5 text-xs" aria-label="Nova data e hora" />
                        </AdminForm>
                      </details>
                    )}
                  </li>
                ))}
                {!list.length && <li className="p-2 text-xs text-muted">Livre</li>}
              </ul>
            </section>
          );
        })}
      </div>
    </>
  );
}
