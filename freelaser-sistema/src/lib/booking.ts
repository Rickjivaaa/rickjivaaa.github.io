import "server-only";
import type { Gender } from "@prisma/client";
import { db } from "./db";
import { availableSlots, countOverlaps, icsFor, localDate, toUtc, weekdayOf } from "./slots";
import { creditAvailable, creditCovers, EVAL_BLOCKING } from "./booking-rules";
import { emailLayout, escapeHtml, queueEmail } from "./email";
import { fmtDateTime } from "./format";

export class BookingError extends Error {}

async function loadContext(unitSlug: string, serviceSlug: string, areaSlugs: string[]) {
  const [unit, service, areas] = await Promise.all([
    db.unit.findFirst({ where: { slug: unitSlug, active: true }, include: { hours: true } }),
    db.service.findFirst({ where: { slug: serviceSlug, active: true } }),
    areaSlugs.length ? db.bodyArea.findMany({ where: { slug: { in: areaSlugs }, active: true } }) : Promise.resolve([]),
  ]);
  if (!unit || !service) throw new BookingError("Unidade ou serviço indisponível.");
  const duration = service.usesBodyAreas && areas.length ? Math.max(service.durationMin, areas.reduce((s, a) => s + a.durationMin, 0)) : service.durationMin;
  return { unit, service, areas, duration };
}

async function dayData(unitId: string, date: string) {
  const from = toUtc(date, "00:00");
  const to = new Date(from.getTime() + 864e5);
  const [existing, blocks] = await Promise.all([
    db.appointment.findMany({ where: { unitId, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { lt: to }, endsAt: { gt: from } }, select: { startsAt: true, endsAt: true } }),
    db.unitBlock.findMany({ where: { OR: [{ unitId }, { unitId: null }], startsAt: { lt: to }, endsAt: { gt: from } }, select: { startsAt: true, endsAt: true } }),
  ]);
  return { existing, blocks };
}

export async function getSlots(unitSlug: string, serviceSlug: string, areaSlugs: string[], date: string): Promise<string[]> {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return [];
  const { unit, duration } = await loadContext(unitSlug, serviceSlug, areaSlugs);
  const h = unit.hours.find((x) => x.weekday === weekdayOf(date));
  if (!h) return [];
  const { existing, blocks } = await dayData(unit.id, date);
  return availableSlots({ date, ...h, slotMinutes: unit.slotMinutes, bufferMinutes: unit.bufferMinutes, capacity: unit.capacity, durationMin: duration, minAdvanceHours: unit.minAdvanceHours, maxAdvanceDays: unit.maxAdvanceDays, now: new Date(), existing, blocks });
}

type BookInput = {
  unitSlug: string;
  serviceSlug: string;
  gender: Gender;
  areaSlugs: string[];
  date: string;
  time: string;
  notes?: string;
  userId: string;
  useCreditId?: string;
  rescheduleId?: string;
};

/**
 * Regras: sempre com conta. Avaliação grátis uma vez por CPF (faltou/cancelou libera de novo).
 * Os demais serviços só com crédito de pacote pago.
 * Transacional: lock por unidade (pg_advisory_xact_lock) serializa reservas concorrentes
 * e a capacidade é conferida de novo dentro da transação.
 */
export async function bookAppointment(input: BookInput) {
  const { unit, service, areas, duration } = await loadContext(input.unitSlug, input.serviceSlug, input.areaSlugs);
  if (service.usesBodyAreas && !areas.length) throw new BookingError("Escolha pelo menos uma área.");
  const user = await db.user.findUnique({ where: { id: input.userId } });
  if (!user) throw new BookingError("Entre na sua conta para agendar.");
  if (service.isFreeEvaluation && !user.cpfHash) throw new BookingError("Para a avaliação grátis, cadastre seu CPF em Área do Cliente → Dados pessoais.");

  const slots = await getSlots(input.unitSlug, input.serviceSlug, input.areaSlugs, input.date);
  if (!slots.includes(input.time)) throw new BookingError("Esse horário acabou de ficar indisponível. Escolha outro.");

  const startsAt = toUtc(input.date, input.time);
  const endsAt = new Date(startsAt.getTime() + duration * 60e3);

  const appt = await db.$transaction(async (tx) => {
    // ordem fixa dos locks (cliente, depois unidade) evita deadlock
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${"user:" + user.id}))`;
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${unit.id}))`;
    const existing = await tx.appointment.findMany({
      where: { unitId: unit.id, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { lt: new Date(endsAt.getTime() + unit.bufferMinutes * 60e3) }, endsAt: { gt: new Date(startsAt.getTime() - unit.bufferMinutes * 60e3) }, NOT: input.rescheduleId ? { id: input.rescheduleId } : undefined },
      select: { startsAt: true, endsAt: true },
    });
    if (countOverlaps(existing, { startsAt, endsAt }, unit.bufferMinutes) >= unit.capacity) throw new BookingError("Esse horário acabou de ser reservado. Escolha outro.");

    let creditId: string | null = null;
    let old: { id: string; creditId: string | null; serviceId: string } | null = null;
    if (input.rescheduleId) {
      old = await tx.appointment.findFirst({ where: { id: input.rescheduleId, userId: user.id, status: { in: ["PENDING", "CONFIRMED"] } } });
      if (!old) throw new BookingError("Agendamento original não encontrado.");
      if (old.serviceId !== service.id) throw new BookingError("Na remarcação o serviço continua o mesmo.");
      await tx.appointment.update({ where: { id: old.id }, data: { status: "CANCELED", notes: "[remarcado]" } });
      creditId = old.creditId; // o crédito acompanha a remarcação
    }

    if (service.isFreeEvaluation) {
      if (!old) {
        const used = await tx.appointment.count({ where: { service: { isFreeEvaluation: true }, status: { in: [...EVAL_BLOCKING] }, user: { cpfHash: user.cpfHash } } });
        if (used) throw new BookingError("Você já usou sua avaliação grátis (uma por CPF).");
      }
    } else if (!old) {
      if (!input.useCreditId) throw new BookingError("Este serviço é agendado com um pacote. Compre o seu na loja.");
      const c = await tx.sessionCredit.findFirst({ where: { id: input.useCreditId, userId: user.id } });
      if (!c || !creditAvailable(c)) throw new BookingError("Este pacote não tem mais sessões disponíveis.");
      if (!creditCovers(c, service, areas.map((a) => a.slug))) throw new BookingError("Este pacote não cobre o serviço ou a área escolhida.");
      await tx.sessionCredit.update({ where: { id: c.id }, data: { used: { increment: 1 } } });
      creditId = c.id;
    }

    return tx.appointment.create({
      data: { unitId: unit.id, serviceId: service.id, gender: input.gender, startsAt, endsAt, userId: user.id, creditId, notes: input.notes, areas: { create: areas.map((a) => ({ areaId: a.id })) } },
    });
  });
  // quem ainda não tinha gênero no perfil fica com o escolhido aqui (vale para os próximos agendamentos)
  if (!user.gender) await db.user.update({ where: { id: user.id }, data: { gender: input.gender } });

  // e-mails: confirmação imediata + lembrete 24h antes
  const to = user.email;
  if (to) {
    const what = `${service.name}${areas.length ? ` — ${areas.map((a) => a.name).join(", ")}` : ""}`;
    const where = `${unit.name} — ${unit.address}, ${unit.city}/${unit.state}`;
    const ics = icsFor({ id: appt.id, title: `Freelaser: ${what}`, startsAt, endsAt, location: where, description: "Agendamento Freelaser Clinic" });
    const body = `<p><b>${escapeHtml(what)}</b><br>${fmtDateTime(startsAt)}<br>${escapeHtml(where)}</p><p>O arquivo anexo adiciona o horário ao seu calendário.</p>`;
    await queueEmail({ to, subject: "Seu agendamento na Freelaser", html: emailLayout("Agendamento recebido!", body, { label: "Ver meus agendamentos", href: `${process.env.APP_URL}/conta/agendamentos` }), ics });
  }
  return appt;
}

/** Lembretes por e-mail para sessões nas próximas 24h (chamado pela rota de cron). */
export async function sendDueReminders(): Promise<number> {
  const soon = await db.appointment.findMany({
    where: { status: { in: ["PENDING", "CONFIRMED"] }, reminderSentAt: null, startsAt: { gt: new Date(), lte: new Date(Date.now() + 24 * 3600e3) } },
    include: { unit: true, service: true, user: true, lead: true },
  });
  for (const a of soon) {
    const to = a.user?.email ?? a.lead?.email;
    if (to) {
      const body = `<p><b>${escapeHtml(a.service.name)}</b><br>${fmtDateTime(a.startsAt)}<br>${escapeHtml(`${a.unit.name} — ${a.unit.address}`)}</p>`;
      await queueEmail({ to, subject: "Lembrete: sua sessão está chegando", html: emailLayout("Te esperamos!", body) });
    }
    await db.appointment.update({ where: { id: a.id }, data: { reminderSentAt: new Date() } });
  }
  return soon.length;
}

export async function cancelAppointment(id: string, userId: string, minHours: number) {
  return db.$transaction(async (tx) => {
    const a = await tx.appointment.findFirst({ where: { id, userId, status: { in: ["PENDING", "CONFIRMED"] } } });
    if (!a) throw new BookingError("Agendamento não encontrado.");
    if (a.startsAt.getTime() - Date.now() < minHours * 3600e3) throw new BookingError(`Cancelamentos só com ${minHours}h de antecedência. Fale com a gente pelo WhatsApp.`);
    await tx.appointment.update({ where: { id }, data: { status: "CANCELED" } });
    if (a.creditId) await tx.sessionCredit.update({ where: { id: a.creditId }, data: { used: { decrement: 1 } } });
  });
}

export const todayLocal = () => localDate(new Date());
