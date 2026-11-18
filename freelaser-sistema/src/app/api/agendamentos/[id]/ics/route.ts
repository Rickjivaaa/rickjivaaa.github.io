import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { icsFor } from "@/lib/slots";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await db.appointment.findUnique({ where: { id }, include: { unit: true, service: true } });
  const user = await getCurrentUser();
  if (!a || (a.userId && a.userId !== user?.id && user?.role !== "ADMIN")) return new Response("Não encontrado", { status: 404 });
  const ics = icsFor({ id: a.id, title: `Freelaser: ${a.service.name}`, startsAt: a.startsAt, endsAt: a.endsAt, location: `${a.unit.name} — ${a.unit.address}, ${a.unit.city}/${a.unit.state}`, description: "Agendamento Freelaser Clinic" });
  return new Response(ics, { headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="freelaser-${a.id}.ics"` } });
}
