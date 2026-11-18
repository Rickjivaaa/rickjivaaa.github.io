"use client";

import { useActionState, useState, useTransition } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import type { FormState } from "@/lib/validation";
import { onlyDigits } from "@/lib/cpf";

/** Formulário ligado a uma server action, com mensagem de erro/sucesso ("Salvo!"). */
export function ActionForm({
  action,
  children,
  submit = "Salvar",
  className = "grid gap-4",
  submitClass = "btn btn-brand justify-self-start",
  resetOnSuccess = false,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode;
  submit?: string;
  className?: string;
  submitClass?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, act, pending] = useActionState(action, undefined);
  return (
    <form action={act} className={className} key={resetOnSuccess && state?.ok ? String(Math.random()) : "form"}>
      {state?.error && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">
          {state.error}
          {state.fields && Object.keys(state.fields).length > 0 && <span className="block font-normal">{Object.values(state.fields).join(" · ")}</span>}
        </p>
      )}
      {state?.ok && state.message && (
        <p role="status" className="flex items-center gap-2 rounded-xl bg-green-50 p-3 text-sm font-bold text-green-800">
          <Check className="size-4" /> {state.message}
        </p>
      )}
      {children}
      <button className={submitClass} disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />} {submit}
      </button>
    </form>
  );
}

export function CopyButton({ text, label = "Copiar" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1800);
      }}
      className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand"
    >
      {done ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {done ? "Copiado!" : label}
    </button>
  );
}

/** Botão que chama uma action com confirmação (ações destrutivas). */
export function ConfirmButton({
  onConfirm,
  children,
  confirmText,
  className = "text-sm font-bold text-red-700 hover:underline",
}: {
  onConfirm: () => Promise<{ ok?: boolean; error?: string } | void>;
  children: React.ReactNode;
  confirmText: string;
  className?: string;
}) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  return (
    <span className="inline-flex flex-col">
      <button
        type="button"
        disabled={pending}
        className={className}
        onClick={() => {
          if (!window.confirm(confirmText)) return;
          start(async () => {
            const r = await onConfirm();
            if (r && r.error) setErr(r.error);
          });
        }}
      >
        {pending ? "Aguarde…" : children}
      </button>
      {err && <span className="mt-1 text-xs text-red-700">{err}</span>}
    </span>
  );
}

/** Campos de endereço com preenchimento automático pelo CEP (ViaCEP). */
export function AddressFields({ defaults, required = true }: { defaults?: Partial<Record<string, string>>; required?: boolean }) {
  const [a, setA] = useState({ cep: "", street: "", district: "", city: "", state: "", ...defaults });
  const [loading, setLoading] = useState(false);
  async function lookup(cep: string) {
    const d = onlyDigits(cep);
    if (d.length !== 8) return;
    setLoading(true);
    try {
      const r = await fetch(`https://viacep.com.br/ws/${d}/json/`).then((x) => x.json());
      if (!r.erro) setA((s) => ({ ...s, street: r.logradouro || s.street, district: r.bairro || s.district, city: r.localidade || s.city, state: r.uf || s.state }));
    } catch {
      /* sem internet: o cliente preenche manualmente */
    } finally {
      setLoading(false);
    }
  }
  const f = (k: keyof typeof a) => ({ value: a[k] ?? "", onChange: (e: React.ChangeEvent<HTMLInputElement>) => setA({ ...a, [k]: e.target.value }) });
  return (
    <div className="grid gap-3 sm:grid-cols-6">
      <div className="sm:col-span-2">
        <label className="label" htmlFor="ad-cep">CEP {loading && <Loader2 className="inline size-3 animate-spin" />}</label>
        <input id="ad-cep" name="cep" required={required} inputMode="numeric" className="input" {...f("cep")} onBlur={(e) => lookup(e.target.value)} placeholder="00000-000" />
      </div>
      <div className="sm:col-span-4">
        <label className="label" htmlFor="ad-recipient">Destinatário</label>
        <input id="ad-recipient" name="recipient" required={required} className="input" defaultValue={defaults?.recipient} />
      </div>
      <div className="sm:col-span-4">
        <label className="label" htmlFor="ad-street">Rua</label>
        <input id="ad-street" name="street" required={required} className="input" {...f("street")} />
      </div>
      <div className="sm:col-span-2">
        <label className="label" htmlFor="ad-number">Número</label>
        <input id="ad-number" name="number" required={required} className="input" />
      </div>
      <div className="sm:col-span-3">
        <label className="label" htmlFor="ad-comp">Complemento</label>
        <input id="ad-comp" name="complement" className="input" />
      </div>
      <div className="sm:col-span-3">
        <label className="label" htmlFor="ad-district">Bairro</label>
        <input id="ad-district" name="district" required={required} className="input" {...f("district")} />
      </div>
      <div className="sm:col-span-4">
        <label className="label" htmlFor="ad-city">Cidade</label>
        <input id="ad-city" name="city" required={required} className="input" {...f("city")} />
      </div>
      <div className="sm:col-span-1">
        <label className="label" htmlFor="ad-state">UF</label>
        <input id="ad-state" name="state" required={required} maxLength={2} className="input uppercase" {...f("state")} />
      </div>
      <div className="sm:col-span-1">
        <label className="label" htmlFor="ad-label">Apelido</label>
        <input id="ad-label" name="label" className="input" defaultValue="Casa" />
      </div>
    </div>
  );
}
