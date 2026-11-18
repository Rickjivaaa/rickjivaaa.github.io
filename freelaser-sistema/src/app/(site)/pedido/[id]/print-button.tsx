"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="inline-flex items-center gap-1.5 text-sm font-bold text-brand print:hidden">
      <Printer className="size-4" /> Imprimir / salvar PDF
    </button>
  );
}
