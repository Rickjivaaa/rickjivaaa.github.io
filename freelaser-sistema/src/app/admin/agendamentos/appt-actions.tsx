"use client";

import { useState, useTransition } from "react";
import type { AppointmentStatus } from "@prisma/client";
import { setAppointmentStatus } from "../actions/ops";

const BTNS: { s: AppointmentStatus; label: string; cls: string }[] = [
  { s: "CONFIRMED", label: "Confirmar", cls: "bg-green-600 text-white" },
  { s: "DONE", label: "Concluído", cls: "bg-brand text-white" },
  { s: "NO_SHOW", label: "Faltou", cls: "bg-gray-500 text-white" },
  { s: "CANCELED", label: "Cancelar", cls: "bg-red-600 text-white" },
];

export function ApptActions({ id, status }: { id: string; status: AppointmentStatus }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState("");
  return (
    <div className="mt-2 flex flex-wrap gap-1">
      {BTNS.filter((b) => b.s !== status).map((b) => (
        <button
          key={b.s}
          type="button"
          disabled={pending}
          onClick={() => {
            if (b.s === "CANCELED" && !confirm("Cancelar este agendamento?")) return;
            start(async () => {
              const r = await setAppointmentStatus(id, b.s);
              setMsg(r?.error ?? "");
            });
          }}
          className={`rounded-full px-2.5 py-1 text-[11px] font-bold disabled:opacity-50 ${b.cls}`}
        >
          {b.label}
        </button>
      ))}
      {msg && <span className="text-xs text-red-700">{msg}</span>}
    </div>
  );
}
