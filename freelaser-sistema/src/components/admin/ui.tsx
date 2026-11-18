"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, GripVertical, ImagePlus, Loader2, Plus, Trash2, Upload, X } from "lucide-react";
import type { FormState } from "@/lib/validation";

/** Formulário do painel com barra "Salvar" fixa e aviso "Salvo!". */
export function AdminForm({ action, children, submit = "Salvar", className = "" }: { action: (s: FormState, f: FormData) => Promise<FormState>; children: React.ReactNode; submit?: string; className?: string }) {
  const [state, act, pending] = useActionState(action, undefined);
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (!state) return;
    setShow(true);
    const t = setTimeout(() => setShow(false), 3500);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <form action={act} className={`grid gap-5 ${className}`}>
      {children}
      <div className="sticky bottom-4 z-10 flex items-center gap-3">
        <button className="btn btn-brand shadow-xl" disabled={pending}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />} {submit}
        </button>
        {show && state?.ok && <span role="status" className="rounded-full bg-green-600 px-4 py-2 text-sm font-bold text-white shadow-lg animate-[fadeUp_.3s_ease]">{state.message ?? "Salvo!"}</span>}
        {show && state?.error && <span role="alert" className="rounded-full bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-lg animate-[fadeUp_.3s_ease]">{state.error}</span>}
      </div>
    </form>
  );
}

export function Field({ label, help, children, wide }: { label: string; help?: string; children: React.ReactNode; wide?: boolean }) {
  return (
    <label className={`block ${wide ? "sm:col-span-2" : ""}`}>
      <span className="label">{label}</span>
      {children}
      {help && <span className="mt-1 block text-xs text-muted">{help}</span>}
    </label>
  );
}

export function Toggle({ name, defaultChecked, label }: { name: string; defaultChecked?: boolean; label: string }) {
  return (
    <label className="flex cursor-pointer items-center gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="peer sr-only" />
      <span className="relative h-7 w-12 rounded-full bg-line transition peer-checked:bg-brand peer-focus-visible:ring-4 peer-focus-visible:ring-accent after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition peer-checked:after:translate-x-5" />
      <span className="text-sm font-semibold">{label}</span>
    </label>
  );
}

async function upload(file: File): Promise<{ url: string; type: string }> {
  const body = new FormData();
  body.append("file", file);
  const r = await fetch("/api/admin/upload", { method: "POST", body });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Falha no envio");
  return j;
}

/** Campo de imagem: enviar arquivo ou colar endereço. */
export function ImageInput({ name, defaultValue, label = "Imagem" }: { name: string; defaultValue?: string | null; label?: string }) {
  const [url, setUrl] = useState(defaultValue ?? "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      <span className="label">{label}</span>
      <div className="flex items-center gap-4">
        <div className="relative grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl bg-brand-soft">
          {url ? <Image src={url} alt="" fill sizes="96px" className="object-cover" unoptimized={url.startsWith("http")} /> : <ImagePlus className="size-8 text-brand/50" />}
        </div>
        <div className="grid gap-2">
          <button type="button" onClick={() => ref.current?.click()} className="btn btn-ghost !py-2 text-sm text-brand" disabled={busy}>
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />} Enviar imagem
          </button>
          {url && (
            <button type="button" onClick={() => setUrl("")} className="text-left text-xs font-semibold text-red-700">
              Remover
            </button>
          )}
          {err && <span className="text-xs text-red-700">{err}</span>}
        </div>
      </div>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          setBusy(true);
          setErr("");
          try {
            setUrl((await upload(f)).url);
          } catch (x) {
            setErr((x as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
      <input type="hidden" name={name} value={url} />
    </div>
  );
}

/** Várias imagens/vídeos (galeria de produto, mídia de post). */
export function MediaListInput({ name, defaultValue, accept = "image/*" }: { name: string; defaultValue: { type: string; url: string }[]; accept?: string }) {
  const [items, setItems] = useState(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  const move = (i: number, d: number) => setItems((l) => {
    const n = [...l];
    const j = i + d;
    if (j < 0 || j >= n.length) return l;
    [n[i], n[j]] = [n[j], n[i]];
    return n;
  });
  return (
    <div>
      <div className="flex flex-wrap gap-3">
        {items.map((m, i) => (
          <div key={m.url + i} className="group relative size-28 overflow-hidden rounded-2xl bg-brand-soft">
            {m.type === "video" ? <video src={m.url} muted className="size-full object-cover" /> : <Image src={m.url} alt="" fill sizes="112px" className="object-cover" unoptimized={m.url.startsWith("http")} />}
            {i === 0 && <span className="absolute top-1 left-1 rounded-full bg-accent px-2 text-[10px] font-bold">capa</span>}
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-black/50 p-1 text-white">
              <button type="button" aria-label="Mover para a esquerda" onClick={() => move(i, -1)}><ArrowUp className="size-4 -rotate-90" /></button>
              <button type="button" aria-label="Remover" onClick={() => setItems((l) => l.filter((_, j) => j !== i))}><X className="size-4" /></button>
              <button type="button" aria-label="Mover para a direita" onClick={() => move(i, 1)}><ArrowDown className="size-4 -rotate-90" /></button>
            </div>
          </div>
        ))}
        <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="grid size-28 place-items-center rounded-2xl border-2 border-dashed border-line text-brand hover:border-brand">
          {busy ? <Loader2 className="size-6 animate-spin" /> : <Plus className="size-6" />}
        </button>
      </div>
      {err && <p className="mt-2 text-xs text-red-700">{err}</p>}
      <input
        ref={ref}
        type="file"
        multiple
        accept={accept}
        className="hidden"
        onChange={async (e) => {
          const files = Array.from(e.target.files ?? []);
          setBusy(true);
          setErr("");
          try {
            for (const f of files) {
              const r = await upload(f);
              setItems((l) => [...l, r]);
            }
          } catch (x) {
            setErr((x as Error).message);
          } finally {
            setBusy(false);
            e.target.value = "";
          }
        }}
      />
      <input type="hidden" name={name} value={JSON.stringify(items)} />
    </div>
  );
}

export function ColorInput({ name, defaultValue, label }: { name: string; defaultValue: string; label: string }) {
  const [v, setV] = useState(defaultValue);
  return (
    <label className="block">
      <span className="label">{label}</span>
      <span className="flex items-center gap-3">
        <input type="color" value={v} onChange={(e) => setV(e.target.value)} className="h-12 w-16 cursor-pointer rounded-xl border-0 bg-transparent" aria-label={label} />
        <input name={name} value={v} onChange={(e) => setV(e.target.value)} pattern="#[0-9a-fA-F]{6}" className="input !w-32 font-mono uppercase" />
        <span className="h-12 flex-1 rounded-xl" style={{ background: v }} aria-hidden="true" />
      </span>
    </label>
  );
}

/** Lista de textos simples (ex.: tecnologias). */
export function StringListInput({ name, defaultValue }: { name: string; defaultValue: string[] }) {
  const [items, setItems] = useState(defaultValue);
  return (
    <div className="grid gap-2">
      {items.map((t, i) => (
        <div key={i} className="flex gap-2">
          <input value={t} onChange={(e) => setItems((l) => l.map((x, j) => (j === i ? e.target.value : x)))} className="input" />
          <button type="button" aria-label="Remover" onClick={() => setItems((l) => l.filter((_, j) => j !== i))} className="text-red-700"><Trash2 className="size-5" /></button>
        </div>
      ))}
      <button type="button" onClick={() => setItems((l) => [...l, ""])} className="inline-flex w-fit items-center gap-1 text-sm font-bold text-brand"><Plus className="size-4" /> Adicionar</button>
      <input type="hidden" name={name} value={JSON.stringify(items.filter(Boolean))} />
    </div>
  );
}

/** Lista de itens com título e texto (ex.: "Somos 100% você"). */
export function ItemsInput({ name, defaultValue }: { name: string; defaultValue: { title: string; text: string }[] }) {
  const [items, setItems] = useState(defaultValue);
  const set = (i: number, k: "title" | "text", v: string) => setItems((l) => l.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="grid gap-3">
      {items.map((it, i) => (
        <div key={i} className="grid gap-2 rounded-2xl bg-bg p-3">
          <div className="flex gap-2">
            <input value={it.title} onChange={(e) => set(i, "title", e.target.value)} placeholder="Título" className="input font-bold" />
            <button type="button" aria-label="Remover" onClick={() => setItems((l) => l.filter((_, j) => j !== i))} className="text-red-700"><Trash2 className="size-5" /></button>
          </div>
          <textarea value={it.text} onChange={(e) => set(i, "text", e.target.value)} placeholder="Texto" rows={2} className="input" />
        </div>
      ))}
      <button type="button" onClick={() => setItems((l) => [...l, { title: "", text: "" }])} className="inline-flex w-fit items-center gap-1 text-sm font-bold text-brand"><Plus className="size-4" /> Adicionar item</button>
      <input type="hidden" name={name} value={JSON.stringify(items)} />
    </div>
  );
}

/** Reordenar arrastando (ou com as setas, para teclado). Gera inputs "order" na ordem final. */
export function SortableList({ items, name = "order" }: { items: { id: string; node: React.ReactNode }[]; name?: string }) {
  const [list, setList] = useState(items);
  const [drag, setDrag] = useState<number | null>(null);
  const move = (from: number, to: number) => setList((l) => {
    if (to < 0 || to >= l.length) return l;
    const n = [...l];
    const [x] = n.splice(from, 1);
    n.splice(to, 0, x);
    return n;
  });
  return (
    <ul className="grid gap-2">
      {list.map((it, i) => (
        <li
          key={it.id}
          draggable
          onDragStart={() => setDrag(i)}
          onDragOver={(e) => {
            e.preventDefault();
            if (drag !== null && drag !== i) {
              move(drag, i);
              setDrag(i);
            }
          }}
          onDragEnd={() => setDrag(null)}
          className={`flex items-center gap-3 rounded-2xl bg-white p-3 shadow-sm transition ${drag === i ? "scale-[1.02] opacity-60 ring-2 ring-accent" : ""}`}
        >
          <GripVertical className="size-5 shrink-0 cursor-grab text-muted" aria-hidden="true" />
          <div className="min-w-0 flex-1">{it.node}</div>
          <button type="button" aria-label="Subir" onClick={() => move(i, i - 1)} className="grid size-8 place-items-center rounded-full hover:bg-bg"><ArrowUp className="size-4" /></button>
          <button type="button" aria-label="Descer" onClick={() => move(i, i + 1)} className="grid size-8 place-items-center rounded-full hover:bg-bg"><ArrowDown className="size-4" /></button>
          <input type="hidden" name={name} value={it.id} />
        </li>
      ))}
    </ul>
  );
}

export function PageTitle({ title, help, children }: { title: string; help?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-5xl">{title}</h1>
        {help && <p className="mt-2 max-w-2xl text-sm text-muted">{help}</p>}
      </div>
      {children}
    </div>
  );
}
