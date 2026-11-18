"use server";

import { db } from "@/lib/db";
import { adminRun, AdminError, fd } from "@/lib/admin";
import { slugify } from "@/lib/format";
import type { FormState } from "@/lib/validation";
import type { AreaGroup, Gender } from "@prisma/client";

const GENDERS = ["FEMALE", "MALE", "BOTH"];
const GROUPS = ["ROSTO", "TRONCO", "BRACOS", "PERNAS", "INTIMAS"];

export async function saveArea(id: string | null, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun(id ? "editar" : "criar", "área do corpo", async () => {
    if (f.s("name").length < 2) throw new AdminError("Informe o nome da área.");
    if (!GENDERS.includes(f.s("gender")) || !GROUPS.includes(f.s("group"))) throw new AdminError("Gênero ou grupo inválido.");
    const regions: string[] = JSON.parse(f.s("svgRegions") || "[]");
    const data = {
      name: f.s("name"),
      description: f.s("description"),
      gender: f.s("gender") as Gender,
      group: f.s("group") as AreaGroup,
      svgRegions: regions.filter((r) => /^[fb]-[a-z-]+$/.test(r)),
      avgSessions: f.opt("avgSessions"),
      priceCents: f.money("price"),
      durationMin: Math.max(5, f.int("durationMin", 20)),
      active: f.bool("active"),
      productId: f.opt("productId"),
    };
    const r = id ? await db.bodyArea.update({ where: { id }, data }) : await db.bodyArea.create({ data: { ...data, slug: slugify(data.name), order: await db.bodyArea.count() } });
    return { id: r.id, data };
  });
}

export async function reorderAreas(_: FormState, form: FormData) {
  const ids = fd(form).list("order");
  return adminRun("reordenar", "áreas", async () => {
    await db.$transaction(ids.map((id, i) => db.bodyArea.update({ where: { id }, data: { order: i } })));
  });
}

export async function saveService(id: string, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("editar", "serviço", async () => {
    const data = {
      name: f.s("name"),
      summary: f.s("summary"),
      description: f.s("description"),
      image: f.opt("image"),
      durationMin: Math.max(5, f.int("durationMin", 30)),
      active: f.bool("active"),
      gender: (GENDERS.includes(f.s("gender")) ? f.s("gender") : "BOTH") as Gender,
    };
    await db.service.update({ where: { id }, data });
    return { id, data };
  });
}

// ---- Unidades ----
export async function saveUnit(id: string | null, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun(id ? "editar" : "criar", "unidade", async () => {
    if (f.s("name").length < 3 || f.s("address").length < 5) throw new AdminError("Informe nome e endereço.");
    const data = {
      name: f.s("name"),
      address: f.s("address"),
      city: f.s("city"),
      state: f.s("state").toUpperCase().slice(0, 2) || "BA",
      cep: f.opt("cep"),
      phone: f.opt("phone"),
      whatsapp: f.opt("whatsapp")?.replace(/\D/g, "") || null,
      mapUrl: f.opt("mapUrl"),
      image: f.opt("image"),
      active: f.bool("active"),
      capacity: Math.max(1, f.int("capacity", 1)),
      slotMinutes: Math.max(5, f.int("slotMinutes", 30)),
      bufferMinutes: Math.max(0, f.int("bufferMinutes", 0)),
      minAdvanceHours: Math.max(0, f.int("minAdvanceHours", 2)),
      maxAdvanceDays: Math.max(1, f.int("maxAdvanceDays", 60)),
    };
    const unit = id ? await db.unit.update({ where: { id }, data }) : await db.unit.create({ data: { ...data, slug: slugify(data.name), order: await db.unit.count() } });
    for (let wd = 0; wd < 7; wd++) {
      const open = f.s(`open${wd}`) || "09:00";
      const close = f.s(`close${wd}`) || "18:00";
      if (!/^\d{2}:\d{2}$/.test(open) || !/^\d{2}:\d{2}$/.test(close)) throw new AdminError("Horário inválido.");
      const closed = !f.bool(`on${wd}`);
      if (!closed && open >= close) throw new AdminError("O horário de fechar precisa ser depois do de abrir.");
      await db.unitHours.upsert({ where: { unitId_weekday: { unitId: unit.id, weekday: wd } }, create: { unitId: unit.id, weekday: wd, open, close, closed }, update: { open, close, closed } });
    }
    return { id: unit.id, data };
  });
}

export async function deleteUnit(id: string) {
  return adminRun("excluir", "unidade", async () => {
    const used = await db.appointment.count({ where: { unitId: id } });
    if (used) {
      await db.unit.update({ where: { id }, data: { active: false } });
      throw new AdminError("A unidade tem agendamentos no histórico, então foi apenas DESATIVADA (some do site).");
    }
    await db.unit.delete({ where: { id } });
    return { id };
  }, "Unidade removida.");
}

export async function addBlock(_: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("criar", "bloqueio de agenda", async () => {
    const startsAt = f.date("startsAt");
    const endsAt = f.date("endsAt");
    if (!startsAt || !endsAt || endsAt <= startsAt) throw new AdminError("Informe início e fim (o fim depois do início).");
    const r = await db.unitBlock.create({ data: { unitId: f.opt("unitId"), startsAt, endsAt, reason: f.s("reason") || "Bloqueio" } });
    return { id: r.id };
  });
}
