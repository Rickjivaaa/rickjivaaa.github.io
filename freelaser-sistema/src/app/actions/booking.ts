"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth";
import { bookAppointment, BookingError, cancelAppointment, getSlots } from "@/lib/booking";
import { rateLimit } from "@/lib/rate-limit";
import { getSettings } from "@/lib/settings";

const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);

export async function slotsAction(unit: string, service: string, areas: string[], date: string): Promise<string[]> {
  const p = z.tuple([slug, slug, z.array(slug).max(30), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]).safeParse([unit, service, areas, date]);
  if (!p.success) return [];
  try {
    return await getSlots(...p.data);
  } catch {
    return [];
  }
}

const bookSchema = z.object({
  unit: slug,
  service: slug,
  gender: z.enum(["FEMALE", "MALE"]),
  areas: z.array(slug).max(30),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  notes: z.string().max(300).optional(),
  creditId: z.string().max(40).optional(),
  rescheduleId: z.string().max(40).optional(),
});

export async function bookAction(input: z.input<typeof bookSchema>): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const p = bookSchema.safeParse(input);
  if (!p.success) return { ok: false, error: "Dados inválidos. Confira os passos." };
  const d = p.data;
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Entre na sua conta para agendar." };
  if (!(await rateLimit(`book:${user.id}`, 10, 3600))) return { ok: false, error: "Muitas tentativas. Tente mais tarde." };
  try {
    const a = await bookAppointment({ unitSlug: d.unit, serviceSlug: d.service, gender: d.gender, areaSlugs: d.areas, date: d.date, time: d.time, notes: d.notes, userId: user.id, useCreditId: d.creditId, rescheduleId: d.rescheduleId });
    revalidatePath("/conta");
    return { ok: true, id: a.id };
  } catch (e) {
    if (e instanceof BookingError) return { ok: false, error: e.message };
    throw e;
  }
}

export async function cancelAppointmentAction(id: string): Promise<{ ok: boolean; error?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Entre na sua conta." };
  const s = await getSettings();
  try {
    await cancelAppointment(id, user.id, s.booking.cancelMinHours);
    revalidatePath("/conta/agendamentos");
    return { ok: true };
  } catch (e) {
    if (e instanceof BookingError) return { ok: false, error: e.message };
    throw e;
  }
}
