import type { Settings } from "@/lib/settings";

type U = { slug: string; name: string; address: string; city: string; state: string; cep: string | null; mapUrl: string | null; hours: { weekday: number; open: string; close: string; closed: boolean }[] };

const DAY = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** Dados estruturados (schema.org) para o Google: uma clínica por unidade. */
export function LocalBusinessJsonLd({ s, units }: { s: Settings; units: U[] }) {
  const base = process.env.APP_URL || "http://localhost:3000";
  const data = units.map((u) => ({
    "@context": "https://schema.org",
    "@type": ["BeautySalon", "LocalBusiness"],
    "@id": `${base}/unidades#${u.slug}`,
    name: `${s.company.brand.replace("®", "")} — ${u.name}`,
    image: `${base}${s.brand.logo}`,
    url: `${base}/unidades#${u.slug}`,
    telephone: `+${s.contact.whatsapp}`,
    priceRange: "$$",
    address: { "@type": "PostalAddress", streetAddress: u.address, addressLocality: u.city, addressRegion: u.state, postalCode: u.cep ?? undefined, addressCountry: "BR" },
    hasMap: u.mapUrl ?? undefined,
    openingHoursSpecification: u.hours.filter((h) => !h.closed).map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: DAY[h.weekday], opens: h.open, closes: h.close })),
    sameAs: [s.contact.instagram, s.contact.facebook],
  }));
  // JSON dentro de <script>: escapa "<" para não fechar a tag
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
