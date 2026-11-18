import "server-only";
import type { User } from "@prisma/client";
import { db } from "./db";
import { creditAvailable, EVAL_BLOCKING } from "./booking-rules";

type G = "FEMALE" | "MALE";
const BOTH: G[] = ["FEMALE", "MALE"];

/** Algo que o cliente pode agendar: a avaliação grátis, um pacote com sessões ou uma remarcação. */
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
  genders: G[];
  rescheduleId?: string;
};

/** Mesmas regras no site (/avaliacao e /agendar) e no app. */
export async function bookingOptions(user: User, mode: "avaliacao" | "pacotes", rescheduleId?: string) {
  const [areas, services, credits, evalUsed, reschedule] = await Promise.all([
    db.bodyArea.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    db.service.findMany({ where: { active: true } }),
    db.sessionCredit.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } }),
    user.cpfHash ? db.appointment.count({ where: { service: { isFreeEvaluation: true }, status: { in: [...EVAL_BLOCKING] }, user: { cpfHash: user.cpfHash } } }) : Promise.resolve(0),
    rescheduleId ? db.appointment.findFirst({ where: { id: rescheduleId, userId: user.id, status: { in: ["PENDING", "CONFIRMED"] } }, include: { service: true, areas: { include: { area: true } } } }) : Promise.resolve(null),
  ]);
  const evalService = services.find((s) => s.isFreeEvaluation);
  const canEval = !!evalService && !!user.cpfHash && !evalUsed;

  const options: BookOption[] = [];
  if (reschedule) {
    options.push({
      key: "reschedule",
      kind: "reschedule",
      label: `Remarcar: ${reschedule.service.name}`,
      sub: reschedule.areas.map((a) => a.area.name).join(", ") || "Escolha o novo dia e horário",
      serviceSlug: reschedule.service.slug,
      areaSlugs: reschedule.areas.map((a) => a.area.slug),
      genders: [reschedule.gender === "MALE" ? "MALE" : "FEMALE"],
      rescheduleId: reschedule.id,
    });
  } else if (mode === "avaliacao") {
    if (canEval) options.push({ key: "avaliacao", kind: "eval", label: evalService!.name, sub: "Grátis, sem compromisso — uma por CPF", serviceSlug: evalService!.slug, areaSlugs: [], genders: BOTH });
  } else {
    for (const c of credits.filter((x) => creditAvailable(x))) {
      const area = c.bodyAreaSlug ? areas.find((a) => a.slug === c.bodyAreaSlug) : null;
      const svc = c.serviceSlug ? services.find((s) => s.slug === c.serviceSlug) : null;
      if ((c.serviceSlug && !svc) || (c.bodyAreaSlug && !area)) continue;
      const left = c.total - c.used;
      options.push({
        key: c.id,
        kind: "credit",
        creditId: c.id,
        label: c.label,
        sub: `${left} de ${c.total} ${left === 1 ? "sessão restante" : "sessões restantes"}`,
        serviceSlug: svc?.slug ?? null,
        areaSlugs: svc ? [] : area ? [area.slug] : null,
        genders: area && area.gender !== "BOTH" ? [area.gender as G] : BOTH,
      });
    }
  }
  return { options, canEval, evalUsed: evalUsed > 0, hasCpf: !!user.cpfHash, reschedule, areas };
}
