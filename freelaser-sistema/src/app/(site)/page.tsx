import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Sparkles, Users, Wallet, Zap } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getHomeSections, getUnits } from "@/lib/queries";
import { waLink } from "@/lib/format";
import { FaqList, PostCard, SectionTitle, UnitCard } from "@/components/shared";
import { CountUp, HeroBlobs, MapTeaser, ScrollRow, ScrubText, SplitTitle } from "@/components/home/motion";
import { WhatsAppIcon } from "@/components/social-icons";
import { LocalBusinessJsonLd } from "@/components/structured-data";

export const revalidate = 60;

type D = Record<string, unknown>;
const str = (d: D, k: string) => (typeof d[k] === "string" ? (d[k] as string) : "");

export default async function Home() {
  const [sections, s, units, services, areas, posts, faqs, testimonials] = await Promise.all([
    getHomeSections(),
    getSettings(),
    getUnits(),
    db.service.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    db.bodyArea.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    db.post.findMany({ where: { status: { not: "DRAFT" }, publishAt: { lte: new Date() } }, orderBy: [{ pinned: "desc" }, { publishAt: "desc" }], take: 3, include: { _count: { select: { likes: true, comments: { where: { status: "APPROVED" } } } } } }),
    db.faq.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
    db.testimonial.findMany({ where: { active: true }, orderBy: { order: "asc" } }),
  ]);

  const teaser = ["axilas", "rosto", "virilha-biquini", "pernas-inteiras", "abdomen", "braco-completo"]
    .map((slug) => areas.find((a) => a.slug === slug))
    .filter((a): a is NonNullable<typeof a> => !!a)
    .map((a) => ({ name: a.name, regions: a.svgRegions.filter((r) => r.startsWith("f-")) }));

  const render = (key: string, d: D) => {
    switch (key) {
      case "hero":
        return (
          <section key={key} className="relative flex min-h-[100svh] items-center overflow-hidden px-4 pt-28 pb-16 sm:px-6">
            <HeroBlobs />
            <div className="relative mx-auto grid w-full max-w-7xl items-center gap-12 lg:grid-cols-[1.2fr_1fr]">
              <div>
                <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-bold text-brand shadow-sm">
                  <Sparkles className="size-4 text-accent" /> {str(d, "kicker")}
                </p>
                <SplitTitle text={str(d, "title")} className="text-[clamp(4rem,13vw,10rem)] text-brand" />
                <p className="mt-6 max-w-xl text-xl font-medium sm:text-2xl" data-reveal data-reveal-delay={300}>
                  {str(d, "subtitle")}
                </p>
                <div className="mt-9 flex flex-wrap gap-3" data-reveal data-reveal-delay={450}>
                  <Link href={str(d, "ctaHref") || "/agendar"} className="btn btn-accent text-lg">
                    {str(d, "ctaLabel")} <ArrowRight className="size-5" />
                  </Link>
                  <Link href={str(d, "secondaryHref") || "/servicos"} className="btn btn-ghost text-lg text-brand">
                    {str(d, "secondaryLabel")}
                  </Link>
                </div>
              </div>
              <div className="relative mx-auto w-full max-w-sm lg:max-w-md" data-parallax="0.12">
                <div className="absolute -inset-4 rotate-6 rounded-[3rem] bg-accent" aria-hidden="true" />
                <div className="relative aspect-[400/768] max-h-[70vh] overflow-hidden rounded-[3rem] shadow-2xl">
                  {str(d, "image") && <Image src={str(d, "image")} alt="Duas mulheres sorrindo — tudo em laser pra você" fill priority sizes="(min-width:1024px) 420px, 90vw" className="object-cover" />}
                </div>
              </div>
            </div>
            <div className="absolute inset-x-0 bottom-0 overflow-hidden bg-brand py-3 text-white" aria-hidden="true">
              <div className="marquee font-heading gap-8 text-2xl">
                {Array.from({ length: 2 }).map((_, k) => (
                  <span key={k} className="flex gap-8 pr-8">
                    {["Sem lâmina", "Sem cera", "Sem foliculite", s.company.slogan, "Alexandrite", "Diode", "Nd:YAG", "LED"].map((t, i) => (
                      <span key={i} className="flex items-center gap-8 whitespace-nowrap">
                        {t} <span className="text-accent">✦</span>
                      </span>
                    ))}
                  </span>
                ))}
              </div>
            </div>
          </section>
        );

      case "manifesto":
        return (
          <section key={key} className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-28 sm:px-6 md:grid-cols-[1.4fr_1fr] md:py-40">
            <ScrubText text={str(d, "text")} className="font-heading text-[clamp(2.4rem,6vw,5rem)] leading-[1] text-brand uppercase" />
            {str(d, "image") && (
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2.5rem]" data-reveal>
                <Image src={str(d, "image")} alt="" fill sizes="(min-width:768px) 40vw, 100vw" className="object-cover" data-parallax="0.08" />
              </div>
            )}
          </section>
        );

      case "tecnologias": {
        const items = Array.isArray(d.items) ? (d.items as string[]) : [];
        return (
          <section key={key} className="overflow-hidden bg-ink py-24 text-white md:py-32">
            <div className="mx-auto max-w-7xl px-4 sm:px-6">
              <p className="mb-3 text-sm font-bold tracking-[.2em] text-accent uppercase" data-reveal>
                {str(d, "title")}
              </p>
              <h2 className="max-w-4xl text-5xl sm:text-7xl" data-reveal>
                Para todos os tipos de pele e pelo
              </h2>
            </div>
            <ScrollRow className="mt-14 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-4 [scrollbar-width:none] sm:gap-5 sm:px-6 md:snap-none md:overflow-visible md:pb-0">
              {items.map((t, i) => (
                <div
                  key={t}
                  className="group relative w-[78%] shrink-0 snap-start overflow-hidden rounded-[2rem] p-7 transition-transform duration-500 hover:-translate-y-2 sm:w-auto sm:min-w-[20rem] sm:flex-1 sm:p-8"
                  style={{ background: i % 2 ? "var(--brand)" : "color-mix(in srgb, var(--accent) 92%, black)", color: i % 2 ? "#fff" : "var(--ink)" }}
                >
                  <Zap className="size-8" aria-hidden="true" />
                  <p className="font-heading mt-12 text-4xl break-words sm:mt-16 sm:text-5xl">{t}</p>
                  <p className="mt-2 text-sm opacity-80">Tecnologia {String(i + 1).padStart(2, "0")}</p>
                  <div className="blob -right-16 -bottom-16 size-40 bg-white/15" aria-hidden="true" />
                </div>
              ))}
            </ScrollRow>
          </section>
        );
      }

      case "servicos":
        return (
          <section key={key} className="mx-auto max-w-7xl px-4 py-24 sm:px-6 md:py-32">
            <SectionTitle kicker="Serviços" title={str(d, "title")} sub={str(d, "subtitle")} />
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {services.map((sv, i) => (
                <Link
                  key={sv.slug}
                  href={sv.isFreeEvaluation ? "/avaliacao" : `/servicos#${sv.slug}`}
                  data-reveal
                  data-reveal-delay={i * 80}
                  className={`card group relative flex min-h-[22rem] flex-col justify-end overflow-hidden p-6 text-white ${i === 0 ? "lg:row-span-2" : ""}`}
                >
                  {sv.image && <Image src={sv.image} alt="" fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover transition-transform duration-700 group-hover:scale-110" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                  <div className="relative">
                    {sv.isFreeEvaluation && <span className="mb-3 inline-block rounded-full bg-accent px-3 py-1 text-xs font-bold text-ink">Grátis</span>}
                    <h3 className="text-4xl">{sv.name}</h3>
                    <p className="mt-2 max-w-sm text-sm text-white/85">{sv.summary}</p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-accent">
                      Saiba mais <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        );

      case "somos": {
        const items = Array.isArray(d.items) ? (d.items as { title: string; text: string }[]) : [];
        const icons = [Users, Zap, Wallet];
        return (
          <section key={key} className="relative overflow-hidden bg-brand-soft py-24 md:py-32">
            <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.3fr] lg:items-center">
              <div data-reveal>
                <p className="font-heading text-[clamp(6rem,20vw,14rem)] leading-none text-brand">
                  <CountUp to={100} suffix="%" />
                </p>
                <h2 className="text-5xl sm:text-6xl">{str(d, "title").replace(/100%\s*/i, "") || "você"}</h2>
              </div>
              <div className="grid gap-4">
                {items.map((it, i) => {
                  const Icon = icons[i % icons.length];
                  return (
                    <div key={i} data-reveal data-reveal-delay={i * 120} className="card flex gap-5 p-6 transition-transform duration-500 hover:translate-x-2">
                      <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent">
                        <Icon className="size-7" aria-hidden="true" />
                      </span>
                      <div>
                        <h3 className="text-3xl text-brand">{it.title}</h3>
                        <p className="mt-1 text-muted">{it.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      }

      case "mapa":
        return (
          <section key={key} className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-24 sm:px-6 md:grid-cols-2 md:py-32">
            <div>
              <SectionTitle kicker="Mapa do corpo" title={str(d, "title")} sub={str(d, "subtitle")} />
              <Link href="/servicos#mapa-do-corpo" className="btn btn-brand text-lg" data-reveal>
                {str(d, "ctaLabel")} <ArrowRight className="size-5" />
              </Link>
            </div>
            <div className="card relative overflow-hidden py-8" data-reveal>
              <div className="blob -top-20 -right-20 size-72 bg-accent/20" aria-hidden="true" />
              <MapTeaser items={teaser} />
            </div>
          </section>
        );

      case "avaliacao":
        return (
          <section key={key} className="px-4 py-12 sm:px-6">
            <div className="relative mx-auto grid max-w-7xl items-center gap-8 overflow-hidden rounded-[3rem] bg-brand p-8 text-white sm:p-14 md:grid-cols-[1.4fr_1fr]" data-reveal>
              <div className="blob -right-24 -bottom-32 size-[26rem] bg-accent/40" aria-hidden="true" />
              <div className="relative">
                <h2 className="text-5xl sm:text-7xl">{str(d, "title")}</h2>
                <p className="mt-5 max-w-lg text-lg text-white/85">{str(d, "text")}</p>
                <Link href="/avaliacao" className="btn btn-accent mt-8 text-lg">
                  {str(d, "ctaLabel")} <ArrowRight className="size-5" />
                </Link>
              </div>
              {str(d, "image") && (
                <div className="relative mx-auto aspect-square w-full max-w-xs">
                  <Image src={str(d, "image")} alt="" fill sizes="320px" className="object-contain" />
                </div>
              )}
            </div>
          </section>
        );

      case "depoimentos":
        if (!testimonials.length) return null;
        return (
          <section key={key} className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
            <SectionTitle title={str(d, "title")} />
            <div className="grid gap-5 md:grid-cols-3">
              {testimonials.map((t, i) => (
                <figure key={t.id} className="card p-6" data-reveal data-reveal-delay={i * 100}>
                  <blockquote className="text-lg">“{t.text}”</blockquote>
                  <figcaption className="mt-4 font-bold text-brand">{t.name}</figcaption>
                </figure>
              ))}
            </div>
          </section>
        );

      case "unidades":
        return (
          <section key={key} className="mx-auto max-w-7xl px-4 py-24 sm:px-6 md:py-32">
            <SectionTitle kicker="Unidades" title={str(d, "title")} />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {units.map((u, i) => (
                <UnitCard key={u.id} u={u} whatsapp={s.contact.whatsapp} delay={i * 100} />
              ))}
            </div>
          </section>
        );

      case "blog":
        if (!posts.length) return null;
        return (
          <section key={key} className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <SectionTitle kicker="Blog" title={str(d, "title")} />
              <Link href="/blog" className="btn btn-ghost mb-10 text-brand">
                Ver tudo <ArrowRight className="size-4" />
              </Link>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {posts.map((p, i) => (
                <PostCard key={p.id} p={p} delay={i * 100} />
              ))}
            </div>
          </section>
        );

      case "faq":
        return (
          <section key={key} className="mx-auto max-w-4xl px-4 py-24 sm:px-6">
            <SectionTitle title={str(d, "title")} center />
            <div data-reveal>
              <FaqList items={faqs} />
            </div>
          </section>
        );

      case "contato":
        return (
          <section key={key} className="px-4 pt-12 pb-28 sm:px-6">
            <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 rounded-[3rem] bg-accent p-8 sm:p-14 md:flex-row md:items-center" data-reveal>
              <div>
                <h2 className="text-5xl sm:text-7xl">{str(d, "title")}</h2>
                <p className="mt-3 max-w-lg text-lg">{str(d, "text")}</p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a href={waLink(s.contact.whatsapp, s.contact.whatsappMessage)} target="_blank" rel="noopener noreferrer" className="btn bg-ink text-lg text-white">
                  <WhatsAppIcon className="size-5" /> Chamar no WhatsApp
                </a>
                <Link href="/contato" className="btn btn-ghost text-lg">
                  Fale conosco
                </Link>
              </div>
            </div>
          </section>
        );
    }
    return null;
  };

  return (
    <>
      <LocalBusinessJsonLd s={s} units={units} />
      {sections.filter((x) => x.visible).map((x) => render(x.key, (x.data ?? {}) as D))}
    </>
  );
}
