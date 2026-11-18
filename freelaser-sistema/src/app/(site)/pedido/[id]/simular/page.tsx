import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { paymentsSimulated } from "@/lib/payments";
import { simulatePaymentAction } from "@/app/actions/shop";
import { brl } from "@/lib/format";

export const metadata = { title: "Pagamento (simulado)", robots: { index: false } };

// Tela de testes: só existe enquanto o Mercado Pago não estiver configurado.
export default async function SimularPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await requireUser(`/pedido/${id}/simular`);
  if (!paymentsSimulated()) redirect(`/pedido/${id}`);
  const o = await db.order.findFirst({ where: { id, userId: u.id } });
  if (!o) notFound();
  if (o.status !== "AWAITING_PAYMENT") redirect(`/pedido/${id}`);
  return (
    <section className="mx-auto max-w-xl px-4 pt-36 pb-28 text-center sm:px-6">
      <p className="rounded-full bg-accent-soft px-4 py-2 text-sm font-bold">Modo de testes — nenhuma cobrança real</p>
      <h1 className="mt-6 text-6xl">Pagamento simulado</h1>
      <p className="mt-3 text-lg">Pedido #{o.number} · <b>{brl(o.totalCents)}</b></p>
      <div className="mt-8 grid gap-3">
        {[["pix", "Simular Pix aprovado"], ["credit_card", "Simular cartão aprovado"], ["ticket", "Simular boleto compensado"]].map(([m, l]) => (
          <form key={m} action={simulatePaymentAction.bind(null, o.id, m)}>
            <button className="btn btn-brand w-full">{l}</button>
          </form>
        ))}
      </div>
      <a href={`/pedido/${o.id}?status=erro`} className="mt-6 inline-block text-sm font-bold text-muted underline">Simular falha</a>
    </section>
  );
}
