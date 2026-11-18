"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Loader2, Minus, Plus, ShoppingBag } from "lucide-react";
import { addToCartAction } from "@/app/actions/shop";
import { brl } from "@/lib/format";

type Variant = { id: string; name: string; priceCents: number | null; stock: number };

export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, setI] = useState(0);
  return (
    <div>
      <div className="card relative aspect-square overflow-hidden bg-brand-soft">
        {images[i] && <Image key={images[i]} src={images[i]} alt={name} fill priority sizes="(min-width:768px) 50vw, 100vw" className="object-cover animate-[fadeUp_.4s_ease]" />}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-2">
          {images.map((src, n) => (
            <button key={src} type="button" onClick={() => setI(n)} aria-label={`Foto ${n + 1}`} aria-pressed={n === i} className={`relative size-20 overflow-hidden rounded-2xl ring-2 ${n === i ? "ring-accent" : "ring-transparent"}`}>
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function BuyBox({ productId, basePrice, listPrice, stock, variants }: { productId: string; basePrice: number; listPrice: number; stock: number; variants: Variant[] }) {
  const [vid, setVid] = useState(variants.find((v) => v.stock > 0)?.id ?? variants[0]?.id ?? null);
  const [qty, setQty] = useState(1);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();
  const v = variants.find((x) => x.id === vid);
  const price = v?.priceCents ?? basePrice;
  const avail = v ? v.stock : stock;

  return (
    <div className="grid gap-5">
      <p>
        {price < listPrice && !v?.priceCents && <span className="mr-3 text-xl text-muted line-through">{brl(listPrice)}</span>}
        <span className="font-heading text-5xl text-brand">{brl(price)}</span>
      </p>
      {variants.length > 0 && (
        <fieldset>
          <legend className="label">Opção</legend>
          <div className="flex flex-wrap gap-2">
            {variants.map((x) => (
              <button key={x.id} type="button" disabled={x.stock <= 0} aria-pressed={x.id === vid} onClick={() => (setVid(x.id), setQty(1))} className={`rounded-full border-[1.5px] px-4 py-2 text-sm font-bold transition disabled:opacity-40 ${x.id === vid ? "border-accent bg-accent" : "border-line bg-white"}`}>
                {x.name}
                {x.stock <= 0 && " (esgotado)"}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <p className={`text-sm font-semibold ${avail > 0 ? "text-green-700" : "text-red-700"}`}>{avail > 0 ? (avail <= 5 ? `Últimas ${avail} unidades!` : "Em estoque") : "Esgotado"}</p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center rounded-full bg-white ring-1 ring-line">
          <button type="button" aria-label="Diminuir" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid size-11 place-items-center">
            <Minus className="size-4" />
          </button>
          <span className="w-8 text-center font-bold" aria-live="polite">{qty}</span>
          <button type="button" aria-label="Aumentar" onClick={() => setQty((q) => Math.min(avail, 20, q + 1))} className="grid size-11 place-items-center">
            <Plus className="size-4" />
          </button>
        </div>
        <button
          type="button"
          disabled={avail <= 0 || pending}
          onClick={() =>
            start(async () => {
              const r = await addToCartAction(productId, vid, qty);
              setMsg(r.ok ? { ok: true, text: "Adicionado ao carrinho!" } : { ok: false, text: r.error ?? "Erro" });
            })
          }
          className="btn btn-accent w-full text-lg sm:w-auto sm:flex-1"
        >
          {pending ? <Loader2 className="size-5 animate-spin" /> : <ShoppingBag className="size-5" />} Adicionar ao carrinho
        </button>
      </div>
      {msg && (
        <p role="status" className={`flex items-center gap-2 rounded-xl p-3 text-sm font-bold ${msg.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-800"}`}>
          {msg.ok && <Check className="size-4" />} {msg.text}
          {msg.ok && (
            <Link href="/carrinho" className="ml-auto underline">
              Ver carrinho
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
