// Regras puras de agenda (sem banco) — testadas em tests/slots.test.ts.
// Salvador/BA não tem horário de verão: fuso fixo -03:00.

export const OFFSET = "-03:00";

export function toUtc(date: string, time: string): Date {
  return new Date(`${date}T${time}:00${OFFSET}`);
}

/** "AAAA-MM-DD" no fuso local da clínica. */
export function localDate(d: Date): string {
  return new Date(d.getTime() - 3 * 3600e3).toISOString().slice(0, 10);
}

export function localTime(d: Date): string {
  return new Date(d.getTime() - 3 * 3600e3).toISOString().slice(11, 16);
}

export function weekdayOf(date: string): number {
  return new Date(`${date}T12:00:00${OFFSET}`).getUTCDay();
}

type Interval = { startsAt: Date; endsAt: Date };

export function overlaps(a: Interval, b: Interval, bufferMin = 0): boolean {
  const buf = bufferMin * 60e3;
  return a.startsAt.getTime() < b.endsAt.getTime() + buf && b.startsAt.getTime() < a.endsAt.getTime() + buf;
}

/** Quantos atendimentos existentes colidem com o intervalo pedido. */
export function countOverlaps(existing: Interval[], wanted: Interval, bufferMin = 0): number {
  return existing.filter((e) => overlaps(e, wanted, bufferMin)).length;
}

export type DayRules = {
  date: string;
  open: string;
  close: string;
  closed: boolean;
  slotMinutes: number;
  bufferMinutes: number;
  capacity: number;
  durationMin: number;
  minAdvanceHours: number;
  maxAdvanceDays: number;
  now: Date;
  existing: Interval[];
  blocks: Interval[];
};

/** Lista os horários livres de um dia respeitando funcionamento, antecedência, bloqueios e capacidade. */
export function availableSlots(r: DayRules): string[] {
  if (r.closed) return [];
  const dayStart = toUtc(r.date, r.open);
  const dayEnd = toUtc(r.date, r.close);
  const earliest = r.now.getTime() + r.minAdvanceHours * 3600e3;
  const latest = r.now.getTime() + r.maxAdvanceDays * 864e5;
  const out: string[] = [];
  for (let t = dayStart.getTime(); t + r.durationMin * 60e3 <= dayEnd.getTime(); t += r.slotMinutes * 60e3) {
    if (t < earliest || t > latest) continue;
    const slot = { startsAt: new Date(t), endsAt: new Date(t + r.durationMin * 60e3) };
    if (r.blocks.some((b) => overlaps(b, slot))) continue;
    if (countOverlaps(r.existing, slot, r.bufferMinutes) >= r.capacity) continue;
    out.push(localTime(slot.startsAt));
  }
  return out;
}

/** Pode cancelar/remarcar? Exige `minHours` de antecedência. */
export function canChange(startsAt: Date, now: Date, minHours: number): boolean {
  return startsAt.getTime() - now.getTime() >= minHours * 3600e3;
}

export function icsFor(a: { id: string; title: string; startsAt: Date; endsAt: Date; location: string; description: string }): string {
  const f = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const esc = (s: string) => s.replace(/[\\;,]/g, (m) => `\\${m}`).replace(/\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Freelaser Clinic//Agendamentos//PT-BR",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${a.id}@freelaser`,
    `DTSTAMP:${f(new Date())}`,
    `DTSTART:${f(a.startsAt)}`,
    `DTEND:${f(a.endsAt)}`,
    `SUMMARY:${esc(a.title)}`,
    `LOCATION:${esc(a.location)}`,
    `DESCRIPTION:${esc(a.description)}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Lembrete Freelaser",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}
