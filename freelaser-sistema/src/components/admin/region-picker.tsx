"use client";

import { useState } from "react";
import { BodyFigure, REGIONS, type FigureGender } from "@/components/body-map/body-figure";

/** Escolha visual das regiões do desenho: clique no corpo para marcar/desmarcar. */
export function RegionPicker({ name, defaultValue }: { name: string; defaultValue: string[] }) {
  const [sel, setSel] = useState<string[]>(defaultValue);
  const [gender, setGender] = useState<FigureGender>("FEMALE");
  const toggle = (id: string) => setSel((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  return (
    <div>
      <div className="mb-3 flex gap-2">
        {(["FEMALE", "MALE"] as const).map((g) => (
          <button key={g} type="button" onClick={() => setGender(g)} aria-pressed={gender === g} className={`rounded-full px-4 py-1.5 text-sm font-bold ${gender === g ? "bg-brand text-white" : "bg-bg"}`}>
            Ver {g === "FEMALE" ? "mulher" : "homem"}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 rounded-3xl bg-bg p-4">
        {(["front", "back"] as const).map((side) => (
          <div key={side} className="text-center">
            <p className="mb-2 text-xs font-bold text-muted uppercase">{side === "front" ? "Frente" : "Costas"}</p>
            <BodyFigure gender={gender} side={side} active={sel} onRegionClick={toggle} className="mx-auto h-80 w-auto" />
          </div>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted">Clique nas partes do desenho para marcar (laranja) ou desmarcar. Regiões invisíveis (aréolas, axilas, linha alba, virilhas) também podem ser escolhidas na lista abaixo.</p>
      <details className="mt-2">
        <summary className="cursor-pointer text-sm font-bold text-brand">Lista de regiões ({sel.length} marcadas)</summary>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {REGIONS.map((r) => (
            <button key={r.id} type="button" onClick={() => toggle(r.id)} aria-pressed={sel.includes(r.id)} className={`rounded-full px-3 py-1 text-xs font-semibold ${sel.includes(r.id) ? "bg-accent" : "bg-white ring-1 ring-line"}`}>
              {r.label}
            </button>
          ))}
        </div>
      </details>
      <input type="hidden" name={name} value={JSON.stringify(sel)} />
    </div>
  );
}
