import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Search } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getTexts } from "@/lib/settings";
import { requireUser } from "@/lib/auth";
import { effectivePrice } from "@/lib/shop";
import { brl } from "@/lib/format";
import { PageHero } from "@/components/shared";

export const metadata: Metadata = { title: "Loja", robots: { index: false } };

type SP = { q?: string; cat?: string; tipo?: string; ordem?: string };
const TYPES: Record<string, string> = { PHYSICAL: "Produtos", PACKAGE: "Pacotes de sessões", GIFT_CARD: "Vale-presente" };

export default async function LojaPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  await requireUser(`/loja`); // catálogo só para clientes logados (verificado no servidor)

  // sem aba "Tudo": sempre uma categoria ativa, padrão = Pacotes de sessões
  const tx = await getTexts();
  const cats = await db.category.findMany({ orderBy: { order: "asc" } });
  const active = cats.find((c) => c.slug === sp.cat) ?? cats.find((c) => c.slug === "pacotes") ?? cats[0];
  const where: Prisma.ProductWhereInput = { active: true, categoryId: active?.id };
  if (sp.q) where.OR = [{ name: { contains: sp.q, mode: "insensitive" } }, { description: { contains: sp.q, mode: "insensitive" } }];
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    sp.ordem === "menor" ? [{ priceCents: "asc" }] : sp.ordem === "maior" ? [{ priceCents: "desc" }] : sp.ordem === "novos" ? [{ createdAt: "desc" }] : [{ featured: "desc" }, { createdAt: "desc" }];

  const products = await db.product.findMany({ where, orderBy, include: { variants: true } });

  const link = (patch: Partial<SP>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/loja${p.size ? `?${p}` : ""}`;
  };

  return (
    <>
      <PageHero kicker={tx("loja_kicker")} title={tx("loja_title")} sub={tx("loja_sub")} image={tx("loja_image") || undefined} />
      <section className="mx-auto max-w-7xl px-4 pb-28 sm:px-6">
        <form className="mb-6 flex flex-wrap gap-3" role="search">
          <label className="relative min-w-60 flex-1">
            <span className="sr-only">Buscar produtos</span>
            <Search className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input name="q" defaultValue={sp.q} placeholder="Buscar na loja" className="input !pl-10" />
          </label>
          {active && <input type="hidden" name="cat" value={active.slug} />}
          <select name="ordem" defaultValue={sp.ordem ?? ""} className="input !w-auto" aria-label="Ordenar">
            <option value="">Destaques</option>
            <option value="novos">Mais novos</option>
            <option value="menor">Menor preço</option>
            <option value="maior">Maior preço</option>
          </select>
          <button className="btn btn-brand">Filtrar</button>
        </form>
        <nav aria-label="Categorias" className="mb-10 flex gap-2 overflow-x-auto pb-1">
          {cats.map((c) => (
            <Link key={c.id} href={link({ cat: c.slug, q: undefined })} aria-current={active?.id === c.id ? "page" : undefined} className={`shrink-0 rounded-full px-5 py-2.5 text-sm font-bold whitespace-nowrap transition ${active?.id === c.id ? "bg-brand text-white shadow-lg" : "bg-white hover:text-brand"}`}>
              {c.name}
            </Link>
          ))}
        </nav>

        {!products.length ? (
          <p className="card p-8 text-center text-muted">Nenhum item nesta categoria{sp.q ? " para essa busca" : " ainda"}.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p, i) => {
              const price = effectivePrice(p);
              const stock = p.variants.length ? p.variants.reduce((s, v) => s + v.stock, 0) : p.stock;
              return (
                <Link key={p.id} href={`/loja/produto/${p.slug}`} className="card group overflow-hidden" data-reveal data-reveal-delay={(i % 4) * 60}>
                  <div className="relative aspect-square overflow-hidden bg-brand-soft">
                    {p.images[0] && <Image src={p.images[0]} alt={p.name} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover transition-transform duration-700 group-hover:scale-105" />}
                    {price < p.priceCents && <span className="absolute top-3 left-3 rounded-full bg-accent px-2.5 py-1 text-xs font-bold">Oferta</span>}
                    {stock <= 0 && <span className="absolute inset-0 grid place-items-center bg-white/70 font-bold">Esgotado</span>}
                  </div>
                  <div className="p-4">
                    <p className="text-xs font-bold text-brand">{TYPES[p.type]}</p>
                    <h2 className="mt-1 font-sans text-base font-bold tracking-normal normal-case">{p.name}</h2>
                    <p className="mt-2">
                      {price < p.priceCents && <span className="mr-2 text-sm text-muted line-through">{brl(p.priceCents)}</span>}
                      <span className="text-lg font-extrabold">{brl(price)}</span>
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}
