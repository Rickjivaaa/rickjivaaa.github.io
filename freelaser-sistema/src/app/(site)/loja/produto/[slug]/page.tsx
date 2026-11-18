import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { effectivePrice } from "@/lib/shop";
import { brl } from "@/lib/format";
import { BuyBox, Gallery } from "./product-view";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = await db.product.findUnique({ where: { slug: (await params).slug }, select: { name: true } });
  return { title: p?.name ?? "Produto", robots: { index: false } };
}

export default async function ProdutoPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  await requireUser(`/loja/produto/${slug}`);
  const p = await db.product.findFirst({ where: { slug, active: true }, include: { variants: { orderBy: { name: "asc" } }, category: true } });
  if (!p) notFound();
  const related = await db.product.findMany({ where: { active: true, categoryId: p.categoryId, NOT: { id: p.id } }, take: 4 });

  return (
    <section className="mx-auto max-w-7xl px-4 pt-28 pb-28 sm:px-6">
      <Link href="/loja" className="mb-6 inline-flex items-center gap-1 text-sm font-bold text-brand">
        <ArrowLeft className="size-4" /> Voltar para a loja
      </Link>
      <div className="grid gap-10 md:grid-cols-2">
        <Gallery images={p.images} name={p.name} />
        <div>
          {p.category && <p className="text-sm font-bold tracking-[.15em] text-brand uppercase">{p.category.name}</p>}
          <h1 className="mt-2 text-5xl sm:text-6xl">{p.name}</h1>
          <p className="mt-5 text-lg whitespace-pre-line text-muted">{p.description}</p>
          {p.type === "PACKAGE" && p.sessions && (
            <p className="mt-4 rounded-2xl bg-brand-soft p-4 text-sm">
              Ao confirmar o pagamento, <b>{p.sessions} créditos de sessão</b> entram na sua conta. Depois é só agendar quando quiser.
            </p>
          )}
          <div className="mt-8">
            <BuyBox productId={p.id} basePrice={effectivePrice(p)} listPrice={p.priceCents} stock={p.stock} variants={p.variants} />
          </div>
          <p className="mt-6 text-xs text-muted">
            Pagamento por Pix, cartão de crédito (parcelado) ou boleto. Veja a <Link href="/legal/trocas" className="underline">política de trocas</Link>.
          </p>
        </div>
      </div>
      {related.length > 0 && (
        <div className="mt-20">
          <h2 className="mb-6 text-4xl">Você também pode gostar</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((r) => (
              <Link key={r.id} href={`/loja/produto/${r.slug}`} className="card p-4 hover:text-brand">
                <p className="font-bold">{r.name}</p>
                <p className="mt-1 text-sm">{brl(effectivePrice(r))}</p>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
