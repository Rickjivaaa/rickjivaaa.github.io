import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { db } from "@/lib/db";
import { getTexts } from "@/lib/settings";
import { BodyMap, type MapArea } from "@/components/body-map/body-map";
import { FaqList, PageHero, SectionTitle } from "@/components/shared";

export const metadata: Metadata = { title: "Serviços e áreas", description: "Depilação a laser feminina e masculina, estética facial e corporal, e avaliação grátis. Veja no mapa do corpo onde fica cada área." };
export const revalidate = 60;

export default async function ServicosPage() {
  const tx = await getTexts();
  const [services, areas, faqs] = await Promise.all([
    db.service.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    db.bodyArea.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    db.faq.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
  ]);
  const productIds = areas.map((a) => a.productId).filter((x): x is string => !!x);
  const products = await db.product.findMany({ where: { id: { in: productIds }, active: true }, select: { id: true, slug: true } });
  const slugOf = new Map(products.map((p) => [p.id, p.slug]));

  const mapAreas: MapArea[] = areas.map((a) => ({
    slug: a.slug,
    name: a.name,
    group: a.group,
    description: a.description,
    gender: a.gender,
    svgRegions: a.svgRegions,
    avgSessions: a.avgSessions,
    priceCents: a.priceCents,
    productSlug: a.productId ? (slugOf.get(a.productId) ?? null) : null,
  }));

  return (
    <>
      <PageHero kicker={tx("servicos_kicker")} title={tx("servicos_title")} sub={tx("servicos_sub")} image={tx("servicos_image") || undefined} />

      <section id="mapa-do-corpo" className="mx-auto max-w-7xl scroll-mt-20 px-4 pb-24 sm:px-6">
        <SectionTitle kicker={tx("servicos_mapKicker")} title={tx("servicos_mapTitle")} sub={tx("servicos_mapSub")} />
        <BodyMap areas={mapAreas} />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
        <SectionTitle kicker={tx("servicos_listKicker")} title={tx("servicos_listTitle")} />
        <div className="space-y-24">
          {services.map((s, i) => (
            <article key={s.slug} id={s.slug} className={`grid scroll-mt-28 items-center gap-10 md:grid-cols-2 ${i % 2 ? "md:[&>div:first-child]:order-last" : ""}`}>
              <div className="relative aspect-[4/3] overflow-hidden rounded-[2.5rem] bg-brand-soft" data-reveal>
                {s.image && <Image src={s.image} alt={s.name} fill sizes="(min-width:768px) 50vw, 100vw" className="object-cover" />}
              </div>
              <div data-reveal data-reveal-delay={120}>
                {s.isFreeEvaluation && <span className="mb-4 inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold">{tx("servicos_evalBadge")}</span>}
                <h2 className="text-5xl text-brand sm:text-6xl">{s.name}</h2>
                <p className="mt-5 text-lg">{s.description}</p>
                <Link href={s.isFreeEvaluation ? "/avaliacao" : `/loja?cat=${s.usesBodyAreas ? "pacotes" : "estetica"}`} className="btn btn-accent mt-8">
                  {s.isFreeEvaluation ? tx("servicos_evalCta") : tx("servicos_packCta")} <ArrowRight className="size-4" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-24 sm:px-6">
        <SectionTitle title={tx("servicos_faqTitle")} center />
        <FaqList items={faqs} />
      </section>
    </>
  );
}
