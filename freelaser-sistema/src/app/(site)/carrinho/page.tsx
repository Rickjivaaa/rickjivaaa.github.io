import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { cartSummary } from "@/lib/shop";
import { getTexts } from "@/lib/settings";
import { PageHero } from "@/components/shared";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Carrinho", robots: { index: false } };

export default async function CarrinhoPage({ searchParams }: { searchParams: Promise<{ cupom?: string }> }) {
  const { cupom = "" } = await searchParams;
  const u = await requireUser("/carrinho");
  const code = cupom.trim().toUpperCase().slice(0, 40);
  const { cart, totals } = await cartSummary(u.id, code || null, 0);
  const tx = await getTexts();
  return (
    <>
      <PageHero kicker={tx("carrinho_kicker")} title={tx("carrinho_title")} />
      <section className="mx-auto max-w-7xl px-4 pb-28 sm:px-6">
        <CartView items={cart} initialCoupon={code} initialTotals={totals} />
      </section>
    </>
  );
}
