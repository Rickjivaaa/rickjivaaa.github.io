"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useTransition } from "react";
import { ArrowLeft, Check, Gift, Loader2, MapPin, Sparkles } from "lucide-react";
import { bookAction, slotsAction } from "@/app/actions/booking";

type Gender = "FEMALE" | "MALE";
type Unit = { slug: string; name: string; address: string; city: string; closedDays: number[]; maxAdvanceDays: number };
type Area = { slug: string; name: string; gender: string };

/** Algo que o cliente pode agendar: a avaliação grátis ou um pacote com sessões. */
export type BookOption = {
  key: string;
  kind: "eval" | "credit" | "reschedule";
  label: string;
  sub: string;
  creditId?: string;
  /** null = depilação (o serviço sai do gênero escolhido) */
  serviceSlug: string | null;
  /** null = qualquer área (o cliente escolhe) */
  areaSlugs: string[] | null;
  genders: Gender[];
  rescheduleId?: string;
};

const DEPIL: Record<Gender, string> = { FEMALE: "depilacao-feminina", MALE: "depilacao-masculina" };
const WD = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

function nextDays(n: number) {
  const base = new Date(Date.now() - 3 * 3600e3); // fuso da clínica (-03:00)
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(base.getTime() + i * 864e5);
    return { date: d.toISOString().slice(0, 10), wd: d.getUTCDay(), label: `${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}` };
  });
}

export function BookingWizard({ units, areas, options, initial, fixed = false }: { units: Unit[]; areas: Area[]; options: BookOption[]; initial: { option?: string; unit?: string; gender?: Gender }; fixed?: boolean }) {
  const router = useRouter();
  const [opt, setOpt] = useState<BookOption | undefined>(() => options.find((o) => o.key === initial.option) ?? (options.length === 1 && options[0].kind === "reschedule" ? options[0] : undefined));
  const [unit, setUnit] = useState(units.find((u) => u.slug === initial.unit)?.slug ?? "");
  // gênero do perfil já vem marcado (o cliente pode trocar neste passo)
  const fit = (o: BookOption | undefined, g: Gender | "") => (o?.genders.length === 1 ? o.genders[0] : g && o?.genders.includes(g as Gender) ? g : "");
  const [gender, setGender] = useState<Gender | "">(() => fit(opt, initial.gender ?? ""));
  const [picked, setPicked] = useState<string[]>(opt?.areaSlugs ?? []);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [slots, setSlots] = useState<string[] | null>(null);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();

  const needsAreas = !!opt && opt.serviceSlug === null && opt.areaSlugs === null;
  const steps = ["O que", "Unidade", "Para quem", ...(needsAreas ? ["Áreas"] : []), "Data", "Horário", "Confirmar"];
  const idx = (name: string) => steps.indexOf(name);
  const [step, setStep] = useState(() => (opt ? (unit ? 2 : 1) : 0));

  const service = opt ? (opt.serviceSlug ?? (gender ? DEPIL[gender] : "")) : "";
  const u = units.find((x) => x.slug === unit);
  const days = useMemo(() => nextDays(Math.min(u?.maxAdvanceDays ?? 30, 45)), [u]);
  const areaNames = picked.map((s) => areas.find((a) => a.slug === s)?.name).filter(Boolean).join(", ");

  useEffect(() => {
    if (steps[step] !== "Horário" || !unit || !service || !date) return;
    setSlots(null);
    slotsAction(unit, service, opt?.serviceSlug ? [] : picked, date).then(setSlots);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, unit, service, date, picked]);

  const go = (n: number) => {
    setError("");
    setStep(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  function choose(o: BookOption) {
    setOpt(o);
    setPicked(o.areaSlugs ?? []);
    setGender(fit(o, gender || initial.gender || ""));
    setDate("");
    setTime("");
    go(unit ? 2 : 1);
  }

  function afterGender() {
    go(needsAreas ? idx("Áreas") : idx("Data"));
  }

  function confirm() {
    if (!opt || !gender) return;
    start(async () => {
      const r = await bookAction({ unit, service, gender, areas: opt.serviceSlug ? [] : picked, date, time, notes: notes || undefined, creditId: opt.creditId, rescheduleId: opt.rescheduleId });
      if (r.ok) router.push(`/agendar/confirmado/${r.id}`);
      else {
        setError(r.error);
        if (/horário/.test(r.error)) {
          setTime("");
          go(idx("Horário"));
        }
      }
    });
  }

  const choice = (on: boolean) => `card w-full p-5 text-left transition-all duration-300 hover:-translate-y-1 ${on ? "ring-3 ring-accent" : "hover:ring-2 hover:ring-brand/30"}`;
  const cur = steps[step];

  return (
    <div>
      <ol className="mb-10 flex gap-1.5" aria-label="Etapas do agendamento">
        {steps.map((s, i) => (
          <li key={s} className={`flex-1 ${fixed && i === 0 ? "hidden" : ""}`}>
            <div className={`h-1.5 rounded-full transition-all duration-500 ${i <= step ? "bg-brand" : "bg-line"}`} />
            <p className={`mt-2 hidden text-xs font-bold sm:block ${i === step ? "text-brand" : "text-muted"}`} aria-current={i === step ? "step" : undefined}>
              {fixed ? i : i + 1}. {s}
            </p>
          </li>
        ))}
      </ol>

      {error && <p role="alert" className="mb-6 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}

      <div key={cur} className="animate-[fadeUp_.45s_ease]">
        {step > 0 && !(step === 1 && fixed) && (
          <button type="button" onClick={() => go(cur === "Data" && !needsAreas && opt?.genders.length === 1 ? 1 : step - 1)} className="mb-6 inline-flex items-center gap-1 text-sm font-bold text-brand">
            <ArrowLeft className="size-4" /> Voltar
          </button>
        )}

        {cur === "O que" && (
          <>
            <h2 className="mb-6 text-4xl">O que você vai agendar?</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {options.map((o) => (
                <button key={o.key} type="button" className={choice(opt?.key === o.key)} onClick={() => choose(o)}>
                  {o.kind === "eval" ? <Sparkles className="mb-3 size-6 text-accent" /> : <Gift className="mb-3 size-6 text-brand" />}
                  <p className="font-heading text-2xl">{o.label}</p>
                  <p className="mt-1 text-sm text-muted">{o.sub}</p>
                </button>
              ))}
            </div>
          </>
        )}

        {cur === "Unidade" && (
          <>
            <h2 className="mb-6 text-4xl">Em qual unidade?</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {units.map((x) => (
                <button
                  key={x.slug}
                  type="button"
                  className={choice(unit === x.slug)}
                  onClick={() => {
                    setUnit(x.slug);
                    setDate("");
                    setTime("");
                    if (gender) afterGender();
                    else go(2);
                  }}
                >
                  <MapPin className="mb-3 size-6 text-brand" />
                  <p className="font-heading text-2xl">{x.name}</p>
                  <p className="mt-1 text-sm text-muted">{x.address} — {x.city}</p>
                </button>
              ))}
            </div>
          </>
        )}

        {cur === "Para quem" && opt && (
          <>
            <h2 className="mb-6 text-4xl">Para quem é?</h2>
            <div className="grid max-w-lg grid-cols-2 gap-4">
              {opt.genders.map((g) => (
                <button
                  key={g}
                  type="button"
                  className={choice(gender === g)}
                  onClick={() => {
                    setGender(g);
                    if (needsAreas) setPicked((p) => p.filter((s) => areas.some((a) => a.slug === s && (a.gender === "BOTH" || a.gender === g))));
                    afterGender();
                  }}
                >
                  <p className="font-heading text-3xl">{g === "FEMALE" ? "Mulher" : "Homem"}</p>
                </button>
              ))}
            </div>
          </>
        )}

        {cur === "Áreas" && (
          <>
            <h2 className="mb-6 text-4xl">Quais áreas?</h2>
            <div className="flex flex-wrap gap-2">
              {areas
                .filter((a) => a.gender === "BOTH" || a.gender === gender)
                .map((a) => {
                  const on = picked.includes(a.slug);
                  return (
                    <button key={a.slug} type="button" aria-pressed={on} onClick={() => setPicked((p) => (on ? p.filter((s) => s !== a.slug) : [...p, a.slug]))} className={`rounded-full border-[1.5px] px-4 py-2 text-sm font-semibold transition-all ${on ? "border-accent bg-accent" : "border-line bg-white hover:border-brand"}`}>
                      {on && <Check className="mr-1 inline size-4" />}
                      {a.name}
                    </button>
                  );
                })}
            </div>
            <button type="button" disabled={!picked.length} onClick={() => go(idx("Data"))} className="btn btn-brand mt-8">
              Continuar
            </button>
          </>
        )}

        {cur === "Data" && (
          <>
            <h2 className="mb-6 text-4xl">Qual dia?</h2>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
              {days.map((d) => {
                const closed = u?.closedDays.includes(d.wd);
                return (
                  <button key={d.date} type="button" disabled={closed} onClick={() => (setDate(d.date), setTime(""), go(idx("Horário")))} className={`rounded-2xl border-[1.5px] p-3 text-center transition-all disabled:opacity-30 ${date === d.date ? "border-accent bg-accent" : "border-line bg-white hover:border-brand"}`} aria-label={`${WD[d.wd]} ${d.label}${closed ? " (fechado)" : ""}`}>
                    <span className="block text-xs font-bold text-muted uppercase">{WD[d.wd]}</span>
                    <span className="font-heading text-2xl">{d.label}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {cur === "Horário" && (
          <>
            <h2 className="mb-6 text-4xl">Qual horário?</h2>
            {slots === null ? (
              <p className="flex items-center gap-2 text-muted"><Loader2 className="size-5 animate-spin" /> Buscando horários livres…</p>
            ) : slots.length === 0 ? (
              <p className="card p-6">
                Não há horários livres nesse dia.{" "}
                <button type="button" className="font-bold text-brand underline" onClick={() => go(idx("Data"))}>Escolher outro dia</button>
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                {slots.map((t) => (
                  <button key={t} type="button" onClick={() => (setTime(t), go(idx("Confirmar")))} className={`rounded-xl border-[1.5px] py-3 font-bold transition-all ${time === t ? "border-accent bg-accent" : "border-line bg-white hover:border-brand"}`}>{t}</button>
                ))}
              </div>
            )}
          </>
        )}

        {cur === "Confirmar" && opt && (
          <>
            <h2 className="mb-6 text-4xl">Confira e confirme</h2>
            <div className="grid gap-6 lg:grid-cols-2">
              <dl className="card grid gap-3 p-6">
                {[
                  ["O que", opt.label],
                  ...(areaNames && !opt.serviceSlug ? [["Áreas", areaNames]] : []),
                  ["Unidade", u?.name],
                  ["Para", gender === "MALE" ? "Homem" : "Mulher"],
                  ["Data", date.split("-").reverse().join("/")],
                  ["Horário", time],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-line pb-2 last:border-0">
                    <dt className="text-muted">{k}</dt>
                    <dd className="text-right font-bold">{v}</dd>
                  </div>
                ))}
              </dl>
              <div className="grid content-start gap-4">
                {opt.kind === "credit" && <p className="rounded-2xl bg-brand-soft p-4 text-sm font-semibold text-brand">Este agendamento usa 1 sessão do seu pacote ({opt.sub}).</p>}
                {opt.kind === "eval" && <p className="rounded-2xl bg-accent-soft p-4 text-sm font-semibold">Avaliação grátis, sem compromisso. Uma por CPF.</p>}
                {opt.kind === "reschedule" && <p className="rounded-2xl bg-bg p-4 text-sm font-semibold">O horário anterior será cancelado automaticamente.</p>}
                <div>
                  <label htmlFor="notes" className="label">Observações (opcional)</label>
                  <textarea id="notes" className="input" rows={3} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <button type="button" onClick={confirm} disabled={pending} className="btn btn-accent text-lg">
                  {pending ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />} Confirmar agendamento
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {cur === "O que" && (
        <p className="mt-8 text-sm text-muted">
          Quer outro tratamento? <Link href="/loja" className="font-bold text-brand underline">Veja os pacotes na loja</Link> — depois do pagamento as sessões ficam liberadas para agendar aqui.
        </p>
      )}
    </div>
  );
}
