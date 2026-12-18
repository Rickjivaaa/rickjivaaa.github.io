import type { Metadata } from "next";
import { getSettings, getTexts } from "@/lib/settings";
import { getUnits } from "@/lib/queries";
import { PageHero, UnitCard } from "@/components/shared";

export const metadata: Metadata = { title: "Unidades", description: "Freelaser no Shopping Bela Vista, Salvador Shopping e Shopping Estrada do Coco." };
export const revalidate = 60;

export default async function UnidadesPage() {
  const [units, s, tx] = await Promise.all([getUnits(), getSettings(), getTexts()]);
  return (
    <>
      <PageHero kicker={tx("unidades_kicker")} title={tx("unidades_title")} sub={tx("unidades_sub")} image={tx("unidades_image") || undefined} />
      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {units.map((u, i) => (
            <UnitCard key={u.id} u={u} whatsapp={s.contact.whatsapp} delay={i * 100} />
          ))}
        </div>
        <div className="mt-16 grid gap-6 lg:grid-cols-3">
          {units.map((u) => (
            <div key={u.id} className="card overflow-hidden" data-reveal>
              <iframe
                title={`Mapa da unidade ${u.name}`}
                src={`https://maps.google.com/maps?q=${encodeURIComponent(`${u.name}, ${u.address}, ${u.city} - ${u.state}`)}&z=15&output=embed`}
                className="h-72 w-full border-0"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
              />
              <p className="p-4 text-sm font-bold text-brand">{u.name}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
