import { notFound } from "next/navigation";
import { getSettings } from "@/lib/settings";
import { LEGAL_DEFAULTS, LEGAL_PAGES, parseLegal, type LegalSlug } from "@/lib/legal";
import { PageHero } from "@/components/shared";

export function generateStaticParams() {
  return Object.keys(LEGAL_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = LEGAL_PAGES[(await params).slug as LegalSlug];
  return { title: p?.title ?? "Página" };
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const page = LEGAL_PAGES[(await params).slug as LegalSlug];
  if (!page) notFound();
  const s = await getSettings();
  const text = s.legal[page.key] || LEGAL_DEFAULTS[page.key];
  // o regulamento do mini game (editado no admin) também aparece no regulamento de promoções
  const blocks = parseLegal(page.key === "promo" ? `${text}\n\n## Regulamento do mini game\n${s.game.regulation}` : text);
  return (
    <>
      <PageHero kicker="Legal" title={page.title} />
      <article className="prose-fl mx-auto max-w-3xl px-4 pb-28 sm:px-6">
        {blocks.map((b, i) =>
          b.type === "h" ? (
            <h2 key={i}>{b.content}</h2>
          ) : b.type === "ul" ? (
            <ul key={i}>
              {(b.content as string[]).map((li, j) => (
                <li key={j}>{li}</li>
              ))}
            </ul>
          ) : (
            <p key={i}>{b.content}</p>
          ),
        )}
      </article>
    </>
  );
}
