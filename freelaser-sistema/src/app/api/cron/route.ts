import { NextResponse } from "next/server";
import { processOutbox } from "@/lib/email";
import { sendDueReminders } from "@/lib/booking";
import { db } from "@/lib/db";

// Rodar a cada 15–60 min (Vercel Cron ou serviço externo) com o header Authorization: Bearer CRON_SECRET.
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const reminders = await sendDueReminders();
  const emails = await processOutbox();
  // publica posts agendados não precisa de ação: a listagem filtra por publishAt <= agora
  await db.session.deleteMany({ where: { expiresAt: { lt: new Date() } } });
  return NextResponse.json({ reminders, emails });
}
