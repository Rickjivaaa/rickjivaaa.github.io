import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cartSummary } from "@/lib/shop";
import { getTexts } from "@/lib/settings";
import { paymentsSimulated } from "@/lib/payments";
import { PageHero } from "@/components/shared";
import { CheckoutForm } from "./checkout-form";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ cupom?: string }> }) {
  const { cupom = "" } = await searchParams;
  const u = await requireUser("/checkout");
  const code = cupom.trim().toUpperCase().slice(0, 40);
  const [{ cart, totals }, addresses] = await Promise.all([cartSummary(u.id, code || null, 0), db.address.findMany({ where: { userId: u.id }, orderBy: { isDefault: "desc" } })]);
  if (!cart.length) redirect("/carrinho");
  const tx = await getTexts();
  return (
    <>
      <PageHero kicker={tx("checkout_kicker")} title={tx("checkout_title")} />
      <section className="mx-auto max-w-7xl px-4 pb-28 sm:px-6">
        <CheckoutForm addresses={addresses} needsShipping={totals.needsShipping} coupon={totals.couponError ? "" : code} initialTotals={totals} simulated={paymentsSimulated()} userName={u.name} />
      </section>
    </>
  );
}
