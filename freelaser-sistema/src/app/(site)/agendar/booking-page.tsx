import Link from "next/link";
import { Lock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getUnits } from "@/lib/queries";
import { getTexts } from "@/lib/settings";
import { bookingOptions } from "@/lib/booking-options";
import { PageHero } from "@/components/shared";
import { BookingWizard } from "./wizard";

export type SP = { unidade?: string; credito?: string; remarcar?: string };
export type Mode = "avaliacao" | "pacotes";

/**
 * Duas entradas separadas:
 * - /avaliacao: só a avaliação grátis (visita à clínica — não é pacote nem produto)
 * - /agendar: só as sessões dos pacotes pagos (e remarcações)
 */
export async function BookingPage({ sp, mode }: { sp: SP; mode: Mode }) {
  const [user, tx] = await Promise.all([getCurrentUser(), getTexts()]);
  const EVAL_SUB = tx("agendar_evalSub");
  const image = tx("agendar_image") || undefined;
  const path = mode === "avaliacao" ? "/avaliacao" : "/agendar";
  const title = mode === "avaliacao" ? tx("agendar_evalTitle") : tx("agendar_packTitle");
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]).toString();
  const next = encodeURIComponent(`${path}${qs ? `?${qs}` : ""}`);

  if (!user) {
    return (
      <>
        <PageHero kicker={tx("agendar_kicker")} title={title} sub={mode === "avaliacao" ? EVAL_SUB : undefined} image={image} />
        <section className="mx-auto max-w-2xl px-4 pb-28 sm:px-6">
          <div className="card p-8 text-center">
            <Lock className="mx-auto size-10 text-brand" />
            <h2 className="mt-4 text-4xl">Entre para agendar</h2>
            <p className="mt-2 text-muted">
              {mode === "avaliacao" ? "A avaliação grátis é agendada pela sua conta (uma por CPF). Criar a conta leva menos de um minuto." : "As sessões dos seus pacotes são agendadas pela sua conta."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link href={`/cadastro?next=${next}`} className="btn btn-accent">Criar conta grátis</Link>
              <Link href={`/entrar?next=${next}`} className="btn btn-ghost text-brand">Já tenho conta</Link>
            </div>
          </div>
        </section>
      </>
    );
  }

  const [units, { options, canEval, reschedule, areas }] = await Promise.all([getUnits(), bookingOptions(user, mode, sp.remarcar)]);

  const initialOption = reschedule ? "reschedule" : mode === "avaliacao" ? options[0]?.key : sp.credito && options.some((o) => o.key === sp.credito) ? sp.credito : options.length === 1 ? options[0].key : undefined;

  return (
    <>
      <PageHero
        kicker={tx("agendar_kicker")}
        image={image}
        title={reschedule ? "Remarcar" : title}
        sub={reschedule ? "Escolha o novo dia e horário. O agendamento anterior é cancelado automaticamente." : mode === "avaliacao" ? EVAL_SUB : tx("agendar_packSub")}
      />
      <section className="mx-auto max-w-5xl px-4 pb-28 sm:px-6">
        {mode === "pacotes" && !reschedule && canEval && (
          <Link href="/avaliacao" className="card mb-10 flex flex-wrap items-center justify-between gap-4 border-2 border-dashed border-accent p-6 transition hover:-translate-y-0.5">
            <span>
              <span className="font-heading block text-3xl text-brand">Ainda não fez sua avaliação?</span>
              <span className="text-sm text-muted">É grátis e separada dos pacotes: você vem à clínica e recebe seu plano.</span>
            </span>
            <span className="btn btn-accent">Agendar avaliação grátis</span>
          </Link>
        )}

        {options.length ? (
          <BookingWizard
            units={units.map((u) => ({ slug: u.slug, name: u.name, address: u.address, city: u.city, maxAdvanceDays: u.maxAdvanceDays, closedDays: [0, 1, 2, 3, 4, 5, 6].filter((d) => !u.hours.some((h) => h.weekday === d && !h.closed)) }))}
            areas={areas.map((a) => ({ slug: a.slug, name: a.name, gender: a.gender }))}
            options={options}
            initial={{ option: initialOption, unit: sp.unidade, gender: user.gender === "FEMALE" || user.gender === "MALE" ? user.gender : undefined }}
            fixed={mode === "avaliacao" || !!reschedule}
          />
        ) : mode === "avaliacao" ? (
          <div className="card p-8 text-center">
            <h2 className="text-4xl">{!user.cpfHash ? "Falta seu CPF" : "Você já agendou sua avaliação"}</h2>
            <p className="mx-auto mt-3 max-w-lg text-muted">
              {!user.cpfHash ? "A avaliação grátis é uma por CPF. Cadastre o seu para agendar." : "A avaliação grátis é uma por CPF. Veja o horário em Meus agendamentos — se cancelar, pode marcar de novo."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {!user.cpfHash ? <Link href="/conta/dados" className="btn btn-accent">Cadastrar meu CPF</Link> : <Link href="/conta/agendamentos" className="btn btn-accent">Meus agendamentos</Link>}
            </div>
          </div>
        ) : (
          <div className="card p-8 text-center">
            <h2 className="text-4xl">Você ainda não tem pacotes</h2>
            <p className="mx-auto mt-3 max-w-lg text-muted">Sessões de depilação e estética são agendadas com os pacotes comprados na loja. Depois do pagamento, elas aparecem aqui.</p>
            <div className="mt-6 flex justify-center">
              <Link href="/loja" className="btn btn-accent">Ver pacotes na loja</Link>
            </div>
          </div>
        )}
      </section>
    </>
  );
}
