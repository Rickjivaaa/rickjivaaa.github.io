import Link from "next/link";
import Image from "next/image";
import { CalendarCheck, Clock, Heart, MapPin, MessageCircle, Navigation, Plus } from "lucide-react";
import { hoursText, waLink } from "@/lib/format";
import { WhatsAppIcon } from "./social-icons";

type UnitCardData = {
  slug: string;
  name: string;
  address: string;
  city: string;
  state: string;
  cep: string | null;
  mapUrl: string | null;
  image: string | null;
  whatsapp: string | null;
  hours: { weekday: number; open: string; close: string; closed: boolean }[];
};

export function UnitCard({ u, whatsapp, delay = 0 }: { u: UnitCardData; whatsapp: string; delay?: number }) {
  return (
    <article id={u.slug} data-reveal data-reveal-delay={delay} className="card group flex scroll-mt-28 flex-col overflow-hidden">
      <div className="relative aspect-[16/10] overflow-hidden bg-brand-soft">
        {u.image && (
          <Image src={u.image} alt={`Unidade ${u.name}`} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-3xl text-brand">{u.name}</h3>
        <p className="mt-3 flex gap-2 text-sm">
          <MapPin className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
          <span>
            {u.address}, {u.city}/{u.state}
            {u.cep ? `, ${u.cep}` : ""}
          </span>
        </p>
        <p className="mt-2 flex gap-2 text-sm">
          <Clock className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden="true" />
          <span>{hoursText(u.hours)}</span>
        </p>
        <div className="mt-auto flex flex-wrap gap-2 pt-6">
          <Link href={`/agendar?unidade=${u.slug}`} className="btn btn-accent !px-4 !py-2.5 text-sm">
            <CalendarCheck className="size-4" /> Agendar nesta unidade
          </Link>
          {u.mapUrl && (
            <a href={u.mapUrl} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !px-4 !py-2.5 text-sm text-brand">
              <Navigation className="size-4" /> Como chegar
            </a>
          )}
          <a
            href={waLink(u.whatsapp || whatsapp, `Olá! Quero falar com a unidade ${u.name}.`)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn !px-4 !py-2.5 bg-[#25D366]/15 text-sm text-[#0b6b31]"
          >
            <WhatsAppIcon className="size-4" /> WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}

export function FaqList({ items }: { items: { id: string; question: string; answer: string }[] }) {
  return (
    <div className="divide-y divide-line rounded-3xl bg-white px-2 shadow-sm">
      {items.map((f) => (
        <details key={f.id} className="group px-4 py-1 [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-bold">
            {f.question}
            <Plus className="size-5 shrink-0 text-brand transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
          </summary>
          <p className="pb-5 text-muted">{f.answer}</p>
        </details>
      ))}
    </div>
  );
}

export type PostCardData = { slug: string; title: string; caption: string; media: unknown; pinned: boolean; _count?: { likes: number; comments: number } };

export function firstMedia(media: unknown): { type: string; url: string } | null {
  return Array.isArray(media) && media[0] && typeof media[0] === "object" ? (media[0] as { type: string; url: string }) : null;
}

export function PostCard({ p, delay = 0 }: { p: PostCardData; delay?: number }) {
  const m = firstMedia(p.media);
  return (
    <Link href={`/blog/${p.slug}`} data-reveal data-reveal-delay={delay} className="card group block overflow-hidden">
      <div className="relative aspect-square overflow-hidden bg-brand-soft">
        {m?.type === "video" ? (
          <video src={m.url} muted playsInline className="size-full object-cover" />
        ) : m ? (
          <Image src={m.url} alt="" fill sizes="(min-width:1024px) 33vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />
        ) : null}
        {p.pinned && <span className="absolute top-3 left-3 rounded-full bg-accent px-3 py-1 text-xs font-bold">Fixado</span>}
      </div>
      <div className="p-5">
        <h3 className="text-2xl group-hover:text-brand">{p.title}</h3>
        <p className="mt-2 line-clamp-2 text-sm text-muted">{p.caption}</p>
        {p._count && (
          <p className="mt-3 flex items-center gap-3 text-xs font-semibold text-muted">
            <span className="flex items-center gap-1"><Heart className="size-3.5" aria-hidden="true" /> {p._count.likes}</span>
            <span className="flex items-center gap-1"><MessageCircle className="size-3.5" aria-hidden="true" /> {p._count.comments}</span>
          </p>
        )}
      </div>
    </Link>
  );
}

export function SectionTitle({ kicker, title, sub, center }: { kicker?: string; title: string; sub?: string; center?: boolean }) {
  return (
    <div data-reveal className={`mb-10 max-w-3xl ${center ? "mx-auto text-center" : ""}`}>
      {kicker && <p className="mb-3 text-sm font-bold tracking-[.2em] text-brand uppercase">{kicker}</p>}
      <h2 className="text-5xl sm:text-6xl md:text-7xl">{title}</h2>
      {sub && <p className="mt-4 text-lg text-muted">{sub}</p>}
    </div>
  );
}

export function PageHero({ kicker, title, sub, image }: { kicker?: string; title: string; sub?: string; image?: string }) {
  // Com imagem (definida no painel): cartão arredondado abaixo do cabeçalho, texto branco sobre a foto.
  if (image) {
    return (
      <section className="px-4 pt-24 pb-14 sm:px-6 sm:pt-28">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2.5rem] px-6 pt-28 pb-12 text-white sm:px-12 sm:pt-40 sm:pb-16">
          <Image src={image} alt="" fill priority sizes="(min-width:1280px) 1280px, 100vw" className="object-cover" unoptimized={image.startsWith("http")} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/35 to-black/10" aria-hidden="true" />
          <div className="relative">
            {kicker && <p className="mb-3 text-sm font-bold tracking-[.2em] text-accent uppercase">{kicker}</p>}
            <h1 className="text-6xl sm:text-7xl md:text-8xl" data-reveal>
              {title}
            </h1>
            {sub && (
              <p className="mt-5 max-w-2xl text-lg text-white/85" data-reveal data-reveal-delay={100}>
                {sub}
              </p>
            )}
          </div>
        </div>
      </section>
    );
  }
  return (
    <section className="relative overflow-hidden px-4 pt-36 pb-14 sm:px-6">
      <div className="blob -top-40 -right-32 size-[26rem] bg-accent/20" aria-hidden="true" />
      <div className="blob top-10 -left-40 size-[22rem] bg-brand/10" aria-hidden="true" style={{ animationDelay: "-4s" }} />
      <div className="relative mx-auto max-w-7xl">
        {kicker && <p className="mb-3 text-sm font-bold tracking-[.2em] text-brand uppercase">{kicker}</p>}
        <h1 className="text-6xl sm:text-7xl md:text-8xl" data-reveal>
          {title}
        </h1>
        {sub && (
          <p className="mt-5 max-w-2xl text-lg text-muted" data-reveal data-reveal-delay={100}>
            {sub}
          </p>
        )}
      </div>
    </section>
  );
}
