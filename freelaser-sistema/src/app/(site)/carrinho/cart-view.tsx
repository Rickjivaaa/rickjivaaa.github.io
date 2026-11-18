"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { Minus, Plus, Tag, Trash2 } from "lucide-react";
import { previewTotalsAction, setCartQtyAction } from "@/app/actions/shop";
import { brl } from "@/lib/format";

type Item = { id: string; slug: string; name: string; image: string | null; unitCents: number; qty: number; stock: number; physical: boolean };
type Totals = Awaited<ReturnType<typeof previewTotalsAction>>;

export function CartView({ items, initialCoupon, initialTotals }: { items: Item[]; initialCoupon: string; initialTotals: Totals }) {
  const [coupon, setCoupon] = useState(initialCoupon);
  const [applied, setApplied] = useState(initialCoupon);
  const [totals, setTotals] = useState(initialTotals);
  const [pending, start] = useTransition();

  useEffect(() => setTotals(initialTotals), [initialTotals]);

  const apply = (code: string) =>
    start(async () => {
      setApplied(code);
      setTotals(await previewTotalsAction(code || null, 0));
    });

  if (!items.length)
    return (
      <div className="card p-10 text-center">
        <p className="font-heading text-4xl">Seu carrinho está vazio</p>
        <Link href="/loja" className="btn btn-accent mt-6">Ir para a loja</Link>
      </div>
    );

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <ul className="grid content-start gap-3">
        {items.map((i) => (
          <li key={i.id} className="card flex gap-4 p-4">
            <div className="relative size-24 shrink-0 overflow-hidden rounded-2xl bg-brand-soft">{i.image && <Image src={i.image} alt="" fill sizes="96px" className="object-cover" />}</div>
            <div className="flex min-w-0 flex-1 flex-col">
              <Link href={`/loja/produto/${i.slug}`} className="font-bold hover:text-brand">{i.name}</Link>
              <p className="text-sm text-muted">{brl(i.unitCents)} cada</p>
              {i.qty > i.stock && <p className="text-sm font-bold text-red-700">Só restam {i.stock} em estoque</p>}
              <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                <div className="flex items-center rounded-full ring-1 ring-line">
                  <button type="button" aria-label="Diminuir" disabled={pending} onClick={() => start(() => setCartQtyAction(i.id, i.qty - 1))} className="grid size-9 place-items-center"><Minus className="size-4" /></button>
                  <span className="w-7 text-center text-sm font-bold">{i.qty}</span>
                  <button type="button" aria-label="Aumentar" disabled={pending || i.qty >= i.stock} onClick={() => start(() => setCartQtyAction(i.id, i.qty + 1))} className="grid size-9 place-items-center disabled:opacity-30"><Plus className="size-4" /></button>
                </div>
                <p className="font-extrabold">{brl(i.unitCents * i.qty)}</p>
                <button type="button" aria-label={`Remover ${i.name}`} onClick={() => start(() => setCartQtyAction(i.id, 0))} className="text-muted hover:text-red-700"><Trash2 className="size-5" /></button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <aside className="card h-fit p-6 lg:sticky lg:top-28">
        <form onSubmit={(e) => (e.preventDefault(), apply(coupon.trim().toUpperCase()))} className="flex gap-2">
          <label className="relative flex-1">
            <span className="sr-only">Cupom</span>
            <Tag className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
            <input value={coupon} onChange={(e) => setCoupon(e.target.value)} placeholder="Cupom" className="input !pl-9 uppercase" />
          </label>
          <button className="btn btn-ghost !px-4 text-brand" disabled={pending}>Aplicar</button>
        </form>
        {applied && totals.couponError && <p className="mt-2 text-sm font-semibold text-red-700">{totals.couponError}</p>}
        {applied && !totals.couponError && <p className="mt-2 text-sm font-semibold text-green-700">Cupom {applied} aplicado!</p>}
        <dl className="mt-6 grid gap-2 text-sm">
          <div className="flex justify-between"><dt>Subtotal</dt><dd>{brl(totals.subtotal)}</dd></div>
          {totals.discount > 0 && <div className="flex justify-between text-green-700"><dt>Desconto</dt><dd>− {brl(totals.discount)}</dd></div>}
          <div className="flex justify-between text-muted"><dt>Frete</dt><dd>{totals.needsShipping ? "calculado no checkout" : "não se aplica"}</dd></div>
          <div className="mt-2 flex justify-between border-t border-line pt-3 text-lg font-extrabold"><dt>Total</dt><dd>{brl(totals.total)}</dd></div>
        </dl>
        <Link href={`/checkout${applied && !totals.couponError ? `?cupom=${applied}` : ""}`} aria-disabled={totals.stockErrors > 0} className={`btn btn-accent mt-6 w-full text-lg ${totals.stockErrors > 0 ? "pointer-events-none opacity-50" : ""}`}>
          Finalizar compra
        </Link>
      </aside>
    </div>
  );
}
