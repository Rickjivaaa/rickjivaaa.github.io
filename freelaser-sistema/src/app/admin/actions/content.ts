"use server";

import { db } from "@/lib/db";
import { adminRun, AdminError, fd } from "@/lib/admin";
import { saveSettings } from "@/lib/settings";
import { PAGE_TEXT_GROUPS } from "@/lib/page-texts";
import type { FormState } from "@/lib/validation";
import type { Prisma } from "@prisma/client";

const HEX = /^#[0-9a-fA-F]{6}$/;
const FONT = /^[A-Za-z0-9 ]{2,40}$/;

export async function saveAppearance(_: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("editar", "aparência", async () => {
    const colors = { primary: f.s("primary"), accent: f.s("accent"), bg: f.s("bg"), text: f.s("text") };
    if (Object.values(colors).some((c) => !HEX.test(c))) throw new AdminError("Use cores no formato #RRGGBB.");
    if (!FONT.test(f.s("headingFont")) || !FONT.test(f.s("bodyFont"))) throw new AdminError("Fonte inválida.");
    const data = { ...colors, headingFont: f.s("headingFont"), bodyFont: f.s("bodyFont"), logo: f.s("logo") || "/brand/logo.png", logoFooter: f.s("logoFooter") || "/brand/logo-footer.png" };
    await saveSettings("brand", data);
    return { data };
  });
}

export async function resetColors() {
  return adminRun("restaurar", "cores padrão", async () => {
    await saveSettings("brand", { primary: "#990099", accent: "#FF9011", bg: "#FBFBFD", text: "#1D1D1F" });
  }, "Cores originais restauradas!");
}

export async function savePopup(_: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("editar", "pop-up", async () => {
    const data = { enabled: f.bool("enabled"), delaySeconds: Math.min(120, Math.max(0, f.int("delaySeconds", 8))), title: f.s("title"), text: f.s("text"), image: f.s("image") };
    await saveSettings("popup", data);
    return { data };
  });
}

export async function saveGeneral(_: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("editar", "configurações", async () => {
    await saveSettings("contact", {
      whatsapp: f.s("whatsapp").replace(/\D/g, ""),
      whatsappLabel: f.s("whatsappLabel"),
      whatsappMessage: f.s("whatsappMessage"),
      sac: f.s("sac"),
      email: f.s("email"),
      instagram: f.s("instagram"),
      instagramHandle: f.s("instagramHandle"),
      facebook: f.s("facebook"),
    });
    await saveSettings("company", { name: f.s("companyName"), brand: f.s("companyBrand"), slogan: f.s("slogan"), since: f.s("since"), cnpj: f.s("cnpj"), city: f.s("city") });
    await saveSettings("seo", { title: f.s("seoTitle"), description: f.s("seoDescription"), ogImage: f.s("ogImage") });
    await saveSettings("booking", { cancelMinHours: Math.max(0, f.int("cancelMinHours", 24)) });
    await saveSettings("shipping", { fixedCents: f.money("fixedShipping") ?? 0, freeAboveCents: f.money("freeAbove") ?? 0, pickupEnabled: f.bool("pickupEnabled") });
  });
}

export async function saveLegal(_: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("editar", "textos legais", async () => {
    await saveSettings("legal", { privacy: f.s("privacy"), terms: f.s("terms"), returns: f.s("returns"), promo: f.s("promo") });
  });
}

// ---- Outras páginas (textos e imagens de páginas internas, menu, rodapé, login) ----
export async function savePageTexts(groupId: string, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("editar", "textos das páginas", async () => {
    const group = PAGE_TEXT_GROUPS.find((g) => g.id === groupId);
    if (!group) throw new AdminError("Grupo de textos desconhecido.");
    const data: Record<string, string> = {};
    for (const field of group.fields) {
      const v = f.s(field.key).slice(0, 2000);
      if (field.key.endsWith("_image") && v && !(v.startsWith("/") && !v.startsWith("//")) && !v.startsWith("https://")) throw new AdminError("Imagem inválida: envie o arquivo pelo botão.");
      data[field.key] = v;
    }
    await saveSettings("pages", data);
    return { data };
  }, "Textos salvos!");
}

// ---- Home ----
export async function saveSectionOrder(_: FormState, form: FormData) {
  const ids = fd(form).list("order");
  const visible = new Set(fd(form).list("visible"));
  return adminRun("reordenar", "seções da home", async () => {
    await db.$transaction(ids.map((id, i) => db.homeSection.update({ where: { id }, data: { order: i, visible: visible.has(id) } })));
  });
}

export async function saveSection(id: string, _: FormState, form: FormData) {
  return adminRun("editar", "seção da home", async () => {
    const cur = await db.homeSection.findUniqueOrThrow({ where: { id } });
    const data = { ...(cur.data as Record<string, unknown>) };
    for (const [k, v] of form.entries()) {
      if (!k.startsWith("d_")) continue;
      const key = k.slice(2);
      const val = String(v);
      data[key] = val.startsWith("[") ? JSON.parse(val) : val;
    }
    await db.homeSection.update({ where: { id }, data: { data: data as Prisma.InputJsonObject } });
    return { id, data };
  });
}

// ---- FAQ / Depoimentos ----
export async function saveFaq(id: string | null, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun(id ? "editar" : "criar", "pergunta frequente", async () => {
    if (f.s("question").length < 3) throw new AdminError("Escreva a pergunta.");
    const data = { question: f.s("question"), answer: f.s("answer"), active: f.bool("active") };
    const r = id ? await db.faq.update({ where: { id }, data }) : await db.faq.create({ data: { ...data, order: await db.faq.count() } });
    return { id: r.id };
  });
}

export async function reorderFaq(_: FormState, form: FormData) {
  const ids = fd(form).list("order");
  return adminRun("reordenar", "perguntas frequentes", async () => {
    await db.$transaction(ids.map((id, i) => db.faq.update({ where: { id }, data: { order: i } })));
  });
}

export async function saveTestimonial(id: string | null, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun(id ? "editar" : "criar", "depoimento", async () => {
    if (!f.s("name") || !f.s("text")) throw new AdminError("Preencha nome e texto (apenas depoimentos reais, com autorização).");
    const data = { name: f.s("name"), text: f.s("text"), photo: f.opt("photo"), active: f.bool("active") };
    const r = id ? await db.testimonial.update({ where: { id }, data }) : await db.testimonial.create({ data });
    return { id: r.id };
  });
}

/** Exclusão genérica com cópia no histórico (permite "desfazer"). */
const DELETABLE = {
  faq: db.faq,
  testimonial: db.testimonial,
  coupon: db.coupon,
  prize: db.prize,
  category: db.category,
  post: db.post,
  unitBlock: db.unitBlock,
} as const;
export type Deletable = keyof typeof DELETABLE;

export async function deleteItem(kind: Deletable, id: string) {
  return adminRun("excluir", kind, async () => {
    const model = DELETABLE[kind] as unknown as { findUnique: (a: object) => Promise<object | null>; delete: (a: object) => Promise<unknown> };
    const snap = await model.findUnique({ where: { id } });
    await model.delete({ where: { id } });
    return { id, data: { kind, snapshot: snap } };
  }, "Excluído. Dá para desfazer no Histórico.");
}

export async function restoreItem(logId: string) {
  return adminRun("restaurar", "item excluído", async () => {
    const log = await db.auditLog.findUniqueOrThrow({ where: { id: logId } });
    const d = log.data as { kind?: Deletable; snapshot?: Record<string, unknown> } | null;
    if (!d?.kind || !d.snapshot || !(d.kind in DELETABLE)) throw new AdminError("Este item não pode ser restaurado.");
    const model = DELETABLE[d.kind] as unknown as { create: (a: object) => Promise<unknown> };
    const snap = { ...d.snapshot };
    for (const [k, v] of Object.entries(snap)) if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}T/.test(v)) snap[k] = new Date(v);
    await model.create({ data: snap });
    return { id: log.entityId };
  }, "Restaurado!");
}
