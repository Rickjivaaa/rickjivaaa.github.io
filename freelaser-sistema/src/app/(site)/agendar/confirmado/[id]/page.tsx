import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarPlus, CheckCircle2 } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { fmtDateTime, waLink } from "@/lib/format";
import { WhatsAppIcon } from "@/components/social-icons";

export const metadata: Metadata = { title: "Agendamento recebido", robots: { index: false } };

export default async function ConfirmadoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [a, user, s] = await Promise.all([
    db.appointment.findUnique({ where: { id }, include: { unit: true, service: true, areas: { include: { area: true } }, lead: true } }),
    getCurrentUser(),
    getSettings(),
  ]);
  // agendamentos de clientes só são visíveis para o próprio cliente (ou admin)
  if (!a || (a.userId && a.userId !== user?.id && user?.role !== "ADMIN")) notFound();
  const what = `${a.service.name}${a.areas.length ? ` (${a.areas.map((x) => x.area.name).join(", ")})` : ""}`;
  const name = user?.name ?? a.lead?.name ?? "";
  const msg = `Olá! Sou ${name} e quero confirmar meu agendamento: ${what}, ${fmtDateTime(a.startsAt)}, unidade ${a.unit.name}.`;

  return (
    <section className="relative overflow-hidden px-4 pt-36 pb-28 sm:px-6">
      <div className="blob -top-32 -right-32 size-[26rem] bg-accent/25" aria-hidden="true" />
      <div className="relative mx-auto max-w-2xl text-center">
        <CheckCircle2 className="mx-auto size-20 text-brand animate-[fadeUp_.6s_ease]" />
        <h1 className="mt-6 text-6xl text-brand">Agendado!</h1>
        <p className="mt-4 text-lg">
          <b>{what}</b>
          <br />
          {fmtDateTime(a.startsAt)} · {a.unit.name}
          <br />
          <span className="text-muted">{a.unit.address}, {a.unit.city}/{a.unit.state}</span>
        </p>
        <p className="mt-4 text-sm text-muted">Status: aguardando confirmação da clínica. Confirme agora pelo WhatsApp para garantir seu horário.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a href={waLink(a.unit.whatsapp || s.contact.whatsapp, msg)} target="_blank" rel="noopener noreferrer" className="btn bg-[#25D366] text-white">
            <WhatsAppIcon className="size-5" /> Confirmar pelo WhatsApp
          </a>
          <a href={`/api/agendamentos/${a.id}/ics`} className="btn btn-ghost text-brand">
            <CalendarPlus className="size-5" /> Adicionar ao calendário
          </a>
        </div>
        {user && (
          <Link href="/conta/agendamentos" className="mt-6 inline-block font-bold text-brand underline">
            Ver meus agendamentos
          </Link>
        )}
      </div>
    </section>
  );
}
