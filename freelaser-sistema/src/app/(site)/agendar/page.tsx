import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BookingPage, type SP } from "./booking-page";

export const metadata: Metadata = { title: "Agendar sessões", description: "Agende as sessões dos seus pacotes." };
export const dynamic = "force-dynamic";

export default async function AgendarPage({ searchParams }: { searchParams: Promise<SP & { servico?: string }> }) {
  const sp = await searchParams;
  // links antigos da avaliação grátis vão para a página própria
  if (sp.servico === "avaliacao-gratis") redirect(`/avaliacao${sp.unidade ? `?unidade=${sp.unidade}` : ""}`);
  return <BookingPage sp={sp} mode="pacotes" />;
}
