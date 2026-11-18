"use server";

import { db } from "@/lib/db";
import { adminRun, AdminError, fd } from "@/lib/admin";
import { saveSettings } from "@/lib/settings";
import { onAppointmentDone } from "@/lib/rewards";
import { slugify } from "@/lib/format";
import type { FormState } from "@/lib/validation";
import type { AppointmentStatus, CommentStatus, PostStatus, PrizeType, Prisma } from "@prisma/client";

// ---- Agendamentos ----
const APPT: AppointmentStatus[] = ["PENDING", "CONFIRMED", "DONE", "CANCELED", "NO_SHOW"];

export async function setAppointmentStatus(id: string, status: AppointmentStatus) {
  return adminRun("status", "agendamento", async () => {
    if (!APPT.includes(status)) throw new AdminError("Status inválido.");
    const a = await db.appointment.findUniqueOrThrow({ where: { id } });
    await db.$transaction(async (tx) => {
      await tx.appointment.update({ where: { id }, data: { status } });
      // cancelamento devolve o crédito de pacote; reativação consome de novo
      if (a.creditId && status === "CANCELED" && a.status !== "CANCELED") await tx.sessionCredit.update({ where: { id: a.creditId }, data: { used: { decrement: 1 } } });
      if (a.creditId && a.status === "CANCELED" && status !== "CANCELED") await tx.sessionCredit.update({ where: { id: a.creditId }, data: { used: { increment: 1 } } });
    });
    if (status === "DONE") await onAppointmentDone(id);
    return { id, data: { from: a.status, to: status } };
  });
}

export async function rescheduleAppointment(id: string, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("remarcar", "agendamento", async () => {
    const startsAt = f.date("startsAt");
    if (!startsAt) throw new AdminError("Informe a nova data e hora.");
    const a = await db.appointment.findUniqueOrThrow({ where: { id } });
    const dur = a.endsAt.getTime() - a.startsAt.getTime();
    await db.appointment.update({ where: { id }, data: { startsAt, endsAt: new Date(startsAt.getTime() + dur), reminderSentAt: null, notes: f.opt("notes") ?? a.notes } });
    return { id };
  });
}

// ---- Clientes ----
export async function addCredits(userId: string, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("créditos", "cliente", async () => {
    const total = f.int("total");
    if (total < 1 || total > 100) throw new AdminError("Quantidade entre 1 e 100.");
    await db.sessionCredit.create({ data: { userId, label: f.s("label") || "Créditos (cortesia)", bodyAreaSlug: f.opt("bodyAreaSlug"), total } });
    return { id: userId, data: { total } };
  }, "Créditos adicionados!");
}

export async function setRole(userId: string, role: "CUSTOMER" | "ADMIN") {
  return adminRun("permissão", "cliente", async (adminId) => {
    if (userId === adminId) throw new AdminError("Você não pode mudar a sua própria permissão.");
    await db.user.update({ where: { id: userId }, data: { role } });
    if (role === "CUSTOMER") await db.session.deleteMany({ where: { userId } });
    return { id: userId, data: { role } };
  });
}

// ---- Blog ----
export async function savePost(id: string | null, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun(id ? "editar" : "criar", "post", async () => {
    if (f.s("title").length < 2) throw new AdminError("Informe o título.");
    const media = JSON.parse(f.s("media") || "[]") as { type: string; url: string }[];
    const status = f.s("status") as PostStatus;
    const publishAt = f.date("publishAt") ?? new Date();
    const data = {
      title: f.s("title"),
      caption: f.s("caption"),
      media: media as unknown as Prisma.InputJsonArray,
      tags: f.s("tags").split(/[\s,#]+/).map((t) => t.toLowerCase().trim()).filter(Boolean).slice(0, 10),
      pinned: f.bool("pinned"),
      status: (["DRAFT", "SCHEDULED", "PUBLISHED"].includes(status) ? status : "DRAFT") as PostStatus,
      publishAt: status === "PUBLISHED" && publishAt > new Date() ? new Date() : publishAt,
    };
    const r = id ? await db.post.update({ where: { id }, data }) : await db.post.create({ data: { ...data, slug: `${slugify(data.title)}-${Date.now().toString(36).slice(-4)}` } });
    return { id: r.id };
  });
}

export async function moderateComment(id: string, status: CommentStatus) {
  return adminRun("moderar", "comentário", async () => {
    await db.comment.update({ where: { id }, data: { status } });
    if (status === "APPROVED") await db.commentReport.deleteMany({ where: { commentId: id } });
    return { id, data: { status } };
  }, status === "APPROVED" ? "Aprovado!" : "Recusado.");
}

// ---- Mini game ----
export async function saveGameSettings(_: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("editar", "mini game", async () => {
    await saveSettings("game", { enabled: f.bool("enabled"), regulation: f.s("regulation") });
  });
}

const PRIZES: PrizeType[] = ["PERCENT", "FIXED", "GIFT", "FREE_SESSION", "NOTHING"];

export async function savePrize(id: string | null, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun(id ? "editar" : "criar", "prêmio", async () => {
    const type = f.s("type") as PrizeType;
    if (!PRIZES.includes(type)) throw new AdminError("Tipo inválido.");
    if (!f.s("name")) throw new AdminError("Informe o nome do prêmio.");
    const value = type === "FIXED" ? (f.money("value") ?? 0) : f.int("value");
    if (type === "PERCENT" && (value < 1 || value > 100)) throw new AdminError("Porcentagem entre 1 e 100.");
    const data = {
      name: f.s("name"),
      type,
      value,
      codePrefix: f.s("codePrefix").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10) || "FREE",
      description: f.s("description"),
      validityDays: Math.max(1, f.int("validityDays", 30)),
      minOrderCents: f.money("minOrder") ?? 0,
      rules: f.opt("rules"),
      quantity: f.intOpt("quantity"),
      weight: Math.max(0, f.int("weight", 1)),
      active: f.bool("active"),
    };
    const r = id ? await db.prize.update({ where: { id }, data }) : await db.prize.create({ data: { ...data, order: await db.prize.count() } });
    return { id: r.id, data };
  });
}
