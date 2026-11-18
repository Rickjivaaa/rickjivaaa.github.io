"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

type V = { id?: string; name: string; price: string; stock: string };

/** Variações do produto (ex.: 50 ml / 120 ml), cada uma com preço opcional e estoque próprio. */
export function VariantsInput({ name, defaultValue }: { name: string; defaultValue: V[] }) {
  const [rows, setRows] = useState<V[]>(defaultValue);
  const set = (i: number, k: keyof V, v: string) => setRows((l) => l.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <div className="grid gap-2">
      {rows.length > 0 && (
        <div className="grid grid-cols-[1fr_120px_100px_32px] gap-2 text-xs font-bold text-muted">
          <span>Opção</span><span>Preço (vazio = padrão)</span><span>Estoque</span><span />
        </div>
      )}
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[1fr_120px_100px_32px] items-center gap-2">
          <input value={r.name} onChange={(e) => set(i, "name", e.target.value)} placeholder="Ex.: 50 ml" className="input" aria-label="Nome da opção" />
          <input value={r.price} onChange={(e) => set(i, "price", e.target.value)} placeholder="R$" className="input" aria-label="Preço da opção" />
          <input value={r.stock} onChange={(e) => set(i, "stock", e.target.value)} type="number" min={0} className="input" aria-label="Estoque da opção" />
          <button type="button" aria-label="Remover opção" onClick={() => setRows((l) => l.filter((_, j) => j !== i))} className="text-red-700"><Trash2 className="size-5" /></button>
        </div>
      ))}
      <button type="button" onClick={() => setRows((l) => [...l, { name: "", price: "", stock: "0" }])} className="inline-flex w-fit items-center gap-1 text-sm font-bold text-brand">
        <Plus className="size-4" /> Adicionar opção
      </button>
      <p className="text-xs text-muted">Com opções, o estoque passa a ser controlado por opção.</p>
      <input type="hidden" name={name} value={JSON.stringify(rows)} />
    </div>
  );
}
