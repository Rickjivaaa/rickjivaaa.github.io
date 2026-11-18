export const TZ = "America/Bahia";

export function brl(cents: number | null | undefined): string {
  if (cents == null) return "[PREENCHER]";
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function fmtDate(d: Date | string, opts: Intl.DateTimeFormatOptions = { dateStyle: "short" }): string {
  return new Date(d).toLocaleString("pt-BR", { timeZone: TZ, ...opts });
}

export function fmtDateTime(d: Date | string): string {
  return fmtDate(d, { dateStyle: "short", timeStyle: "short" });
}

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function waLink(number: string, text?: string): string {
  const n = (number || "").replace(/\D/g, "");
  return `https://wa.me/${n}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export const ORDER_STATUS: Record<string, string> = {
  AWAITING_PAYMENT: "Aguardando pagamento",
  PAID: "Pago",
  PREPARING: "Separando",
  SHIPPED: "Enviado",
  DELIVERED: "Entregue",
  CANCELED: "Cancelado",
  REFUNDED: "Reembolsado",
};

export const APPT_STATUS: Record<string, string> = {
  PENDING: "Pendente",
  CONFIRMED: "Confirmado",
  DONE: "Concluído",
  CANCELED: "Cancelado",
  NO_SHOW: "Faltou",
};

export const GENDER_LABEL: Record<string, string> = { FEMALE: "Feminino", MALE: "Masculino", BOTH: "Ambos" };

export const GROUP_LABEL: Record<string, string> = {
  ROSTO: "Rosto",
  TRONCO: "Tronco",
  BRACOS: "Braços",
  PERNAS: "Pernas",
  INTIMAS: "Íntimas",
};

const WEEK = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

/** Agrupa dias com o mesmo horário: "seg–sáb 09h–22h · dom 13h–21h". */
export function hoursText(hours: { weekday: number; open: string; close: string; closed: boolean }[]): string {
  const order = [1, 2, 3, 4, 5, 6, 0];
  const byDay = new Map(hours.map((h) => [h.weekday, h]));
  const groups: { days: number[]; label: string }[] = [];
  for (const d of order) {
    const h = byDay.get(d);
    if (!h || h.closed) continue;
    const label = `${h.open.replace(":00", "h")}–${h.close.replace(":00", "h")}`;
    const last = groups.at(-1);
    if (last && last.label === label && order.indexOf(last.days.at(-1)!) === order.indexOf(d) - 1) last.days.push(d);
    else groups.push({ days: [d], label });
  }
  return groups.map((g) => `${WEEK[g.days[0]]}${g.days.length > 1 ? `–${WEEK[g.days.at(-1)!]}` : ""} ${g.label}`).join(" · ");
}
