"use client";

import { useEffect, useState, useTransition } from "react";
import { CreditCard, Loader2, Lock, QrCode, Receipt, Truck } from "lucide-react";
import { placeOrderAction, previewTotalsAction, quoteAction } from "@/app/actions/shop";
import { brl } from "@/lib/format";
import { AddressFields } from "@/components/forms";
import type { ShipOption } from "@/lib/shipping";

type Address = { id: string; label: string; recipient: string; street: string; number: string; district: string; city: string; state: string; cep: string; isDefault: boolean };
type Totals = Awaited<ReturnType<typeof previewTotalsAction>>;

export function CheckoutForm({ addresses, needsShipping, coupon, initialTotals, simulated, userName }: { addresses: Address[]; needsShipping: boolean; coupon: string; initialTotals: Totals; simulated: boolean; userName: string }) {
  const [addrId, setAddrId] = useState(addresses.find((a) => a.isDefault)?.id ?? addresses[0]?.id ?? "new");
  const [newCep, setNewCep] = useState("");
  const [options, setOptions] = useState<ShipOption[] | null>(null);
  const [ship, setShip] = useState("");
  const [totals, setTotals] = useState(initialTotals);
  const [error, setError] = useState("");
  const [quoting, startQuote] = useTransition();
  const [placing, startPlace] = useTransition();

  const cep = addrId === "new" ? newCep : (addresses.find((a) => a.id === addrId)?.cep ?? "");

  useEffect(() => {
    const d = cep.replace(/\D/g, "");
    if (!needsShipping) {
      startQuote(async () => {
        const o = await quoteAction("");
        setOptions(o);
        setShip(o[0]?.id ?? "");
      });
      return;
    }
    startQuote(async () => {
      const o = await quoteAction(d.length === 8 ? d : "");
      setOptions(o);
      setShip((cur) => (o.some((x) => x.id === cur) ? cur : (o.find((x) => !x.id.startsWith("pickup:"))?.id ?? o[0]?.id ?? "")));
    });
  }, [cep, needsShipping]);

  const shipCents = options?.find((o) => o.id === ship)?.cents ?? 0;
  useEffect(() => {
    previewTotalsAction(coupon || null, shipCents).then(setTotals);
  }, [coupon, shipCents]);

  const isPickup = ship.startsWith("pickup:");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const fd = new FormData(e.currentTarget);
    const newAddress =
      needsShipping && !isPickup && addrId === "new"
        ? { label: String(fd.get("label") || "Casa"), recipient: String(fd.get("recipient")), cep: String(fd.get("cep")), street: String(fd.get("street")), number: String(fd.get("number")), complement: String(fd.get("complement") || "") || undefined, district: String(fd.get("district")), city: String(fd.get("city")), state: String(fd.get("state")) }
        : undefined;
    startPlace(async () => {
      const r = await placeOrderAction({ shippingId: ship, addressId: addrId !== "new" ? addrId : undefined, newAddress, cep, coupon: coupon || undefined });
      if (!r.ok) setError(r.error);
      else window.location.href = r.url;
    });
  }

  return (
    <form onSubmit={submit} className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <div className="grid content-start gap-6">
        {needsShipping && (
          <section className="card p-6">
            <h2 className="mb-4 text-3xl">Entrega</h2>
            {addresses.length > 0 && (
              <div className="mb-4 grid gap-2">
                {addresses.map((a) => (
                  <label key={a.id} className={`flex cursor-pointer gap-3 rounded-2xl border-[1.5px] p-4 text-sm ${addrId === a.id ? "border-accent bg-accent-soft" : "border-line"}`}>
                    <input type="radio" name="addr" checked={addrId === a.id} onChange={() => setAddrId(a.id)} className="accent-[var(--brand)]" />
                    <span>
                      <b>{a.label}</b> — {a.street}, {a.number}, {a.district}, {a.city}/{a.state} · {a.cep}
                    </span>
                  </label>
                ))}
                <label className={`flex cursor-pointer gap-3 rounded-2xl border-[1.5px] p-4 text-sm ${addrId === "new" ? "border-accent bg-accent-soft" : "border-line"}`}>
                  <input type="radio" name="addr" checked={addrId === "new"} onChange={() => setAddrId("new")} className="accent-[var(--brand)]" /> Novo endereço
                </label>
              </div>
            )}
            {addrId === "new" && (
              <div onBlur={(e) => e.target instanceof HTMLInputElement && e.target.name === "cep" && setNewCep(e.target.value)}>
                {isPickup && <p className="mb-3 text-sm text-muted">Vai retirar na unidade? O endereço é opcional. Para receber em casa, preencha o CEP e escolha o frete abaixo.</p>}
                <AddressFields defaults={{ recipient: userName }} required={!isPickup} />
              </div>
            )}
          </section>
        )}

        {needsShipping && (
        <section className="card p-6">
          <h2 className="mb-4 flex items-center gap-2 text-3xl"><Truck className="size-7 text-brand" /> Entrega dos produtos físicos</h2>
          {quoting && <p className="flex items-center gap-2 text-sm text-muted"><Loader2 className="size-4 animate-spin" /> Calculando…</p>}
          {options && !options.length && <p className="text-sm text-muted">Informe o CEP para ver as opções de entrega.</p>}
          <div className="grid gap-2">
            {options?.map((o) => (
              <label key={o.id} className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border-[1.5px] p-4 text-sm ${ship === o.id ? "border-accent bg-accent-soft" : "border-line"}`}>
                <span className="flex items-center gap-3">
                  <input type="radio" name="ship" checked={ship === o.id} onChange={() => setShip(o.id)} className="accent-[var(--brand)]" />
                  {o.label}
                  {o.days ? <span className="text-muted">· até {o.days} dias úteis</span> : null}
                </span>
                <b>{o.cents ? brl(o.cents) : "Grátis"}</b>
              </label>
            ))}
          </div>
        </section>
        )}

        <section className="card p-6">
          <h2 className="mb-4 text-3xl">Pagamento</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              [QrCode, "Pix", "Aprovação na hora"],
              [CreditCard, "Cartão de crédito", "Em até 12x"],
              [Receipt, "Boleto", "Compensa em até 3 dias úteis"],
            ].map(([Icon, t, s]) => {
              const I = Icon as typeof QrCode;
              return (
                <div key={t as string} className="rounded-2xl bg-bg p-4">
                  <I className="size-6 text-brand" />
                  <p className="mt-2 font-bold">{t as string}</p>
                  <p className="text-xs text-muted">{s as string}</p>
                </div>
              );
            })}
          </div>
          <p className="mt-4 flex items-center gap-2 text-sm text-muted">
            <Lock className="size-4" /> {simulated ? "Modo de testes: o pagamento será SIMULADO (configure o Mercado Pago para cobrar de verdade)." : "Você escolhe a forma de pagamento no ambiente seguro do Mercado Pago."}
          </p>
        </section>
      </div>

      <aside className="card h-fit p-6 lg:sticky lg:top-28">
        <h2 className="mb-4 text-3xl">Resumo</h2>
        <dl className="grid gap-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{brl(totals.subtotal)}</dd></div>
          {totals.discount > 0 && <div className="flex justify-between text-green-700"><dt>Desconto ({coupon})</dt><dd>− {brl(totals.discount)}</dd></div>}
          {needsShipping && <div className="flex justify-between"><dt>Frete</dt><dd>{totals.shipping ? brl(totals.shipping) : "Grátis"}</dd></div>}
          <div className="mt-2 flex justify-between border-t border-line pt-3 text-lg font-extrabold"><dt>Total</dt><dd>{brl(totals.total)}</dd></div>
        </dl>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
        <button className="btn btn-accent mt-6 w-full text-lg" disabled={placing || !ship}>
          {placing ? <Loader2 className="size-5 animate-spin" /> : <Lock className="size-5" />} Ir para o pagamento
        </button>
        <p className="mt-3 text-center text-xs text-muted">Ao continuar você concorda com os termos de uso e a política de trocas.</p>
      </aside>
    </form>
  );
}
