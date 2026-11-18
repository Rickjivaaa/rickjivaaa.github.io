import type { Metadata } from "next";
import { BookingPage, type SP } from "../agendar/booking-page";

export const metadata: Metadata = { title: "Avaliação grátis", description: "Agende sua avaliação grátis, sem custo e sem compromisso, em uma das unidades Freelaser." };
export const dynamic = "force-dynamic";

export default async function AvaliacaoPage({ searchParams }: { searchParams: Promise<SP> }) {
  return <BookingPage sp={await searchParams} mode="avaliacao" />;
}
