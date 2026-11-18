"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import { RotateCcw } from "lucide-react";
import { BodyFigure, sideOf, type FigureGender, type FigureSide } from "./body-figure";
import { brl, GROUP_LABEL } from "@/lib/format";

export type MapArea = {
  slug: string;
  name: string;
  group: string;
  description: string;
  gender: "FEMALE" | "MALE" | "BOTH";
  svgRegions: string[];
  avgSessions: string | null;
  priceCents: number | null;
  productSlug: string | null;
};

const FULL = { x: 0, y: 0, w: 240, h: 540 };
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function BodyMap({ areas, compact = false }: { areas: MapArea[]; compact?: boolean }) {
  const [gender, setGender] = useState<FigureGender>("FEMALE");
  const visible = useMemo(() => areas.filter((a) => a.gender === "BOTH" || a.gender === gender), [areas, gender]);
  const [selected, setSelected] = useState<string>(() => visible.find((a) => a.slug === "axilas")?.slug ?? visible[0]?.slug);
  const [side, setSide] = useState<FigureSide>("front");
  const area = visible.find((a) => a.slug === selected) ?? visible[0];
  const active = useMemo(() => new Set(area?.svgRegions ?? []), [area]);

  const stageRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<HTMLDivElement>(null);
  const vb = useRef({ ...FULL });

  // Se a área escolhida não existe para o gênero, troca para a primeira disponível.
  useEffect(() => {
    if (!visible.some((a) => a.slug === selected) && visible[0]) setSelected(visible[0].slug);
  }, [visible, selected]);

  // Gira automaticamente quando a área só existe do outro lado.
  useEffect(() => {
    if (!area) return;
    const sides = new Set(area.svgRegions.map(sideOf));
    if (sides.size && !sides.has(side)) flip([...sides][0]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area?.slug]);

  // "Câmera": aproxima suavemente da região destacada.
  useEffect(() => {
    const svg = stageRef.current?.querySelector("svg");
    if (!svg) return;
    const els = Array.from(svg.querySelectorAll<SVGGraphicsElement>(".rg.on"));
    let target = { ...FULL };
    if (els.length) {
      let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
      for (const el of els) {
        const b = el.getBBox();
        x1 = Math.min(x1, b.x); y1 = Math.min(y1, b.y); x2 = Math.max(x2, b.x + b.width); y2 = Math.max(y2, b.y + b.height);
      }
      const pad = 40;
      const bw = x2 - x1 + pad * 2, bh = y2 - y1 + pad * 2;
      // zoom moderado: no máximo 1,8x, mantendo a proporção da figura
      let h = Math.max(bh, bw * (540 / 240), 540 / 1.8);
      h = Math.min(h, 540);
      const w = h * (240 / 540);
      const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2;
      target = { w, h, x: Math.min(Math.max(cx - w / 2, 0), 240 - w), y: Math.min(Math.max(cy - h / 2, 0), 540 - h) };
    }
    const apply = () => svg.setAttribute("viewBox", `${vb.current.x} ${vb.current.y} ${vb.current.w} ${vb.current.h}`);
    if (reduced()) {
      vb.current = target;
      apply();
      return;
    }
    const t = gsap.to(vb.current, { ...target, duration: 0.6, ease: "power3.inOut", onUpdate: apply });
    return () => {
      t.kill();
    };
  }, [active, side, gender]);

  // "Respiração" leve da figura.
  useEffect(() => {
    if (reduced() || !flipRef.current) return;
    const t = gsap.to(flipRef.current, { scale: 1.012, y: -2, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "50% 100%" });
    return () => {
      t.kill();
    };
  }, []);

  function flip(next?: FigureSide) {
    const to = next ?? (side === "front" ? "back" : "front");
    if (reduced() || !stageRef.current) return setSide(to);
    gsap
      .timeline()
      .to(stageRef.current, { rotateY: 90, opacity: 0.4, duration: 0.25, ease: "power2.in", onComplete: () => setSide(to) })
      .to(stageRef.current, { rotateY: 0, opacity: 1, duration: 0.35, ease: "power2.out" });
  }

  function changeGender(g: FigureGender) {
    if (g === gender) return;
    if (!reduced() && stageRef.current) {
      gsap.fromTo(stageRef.current, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.5, ease: "power2.out" });
    }
    setGender(g);
  }

  const groups = useMemo(() => {
    const m = new Map<string, MapArea[]>();
    for (const a of visible) m.set(a.group, [...(m.get(a.group) ?? []), a]);
    return Object.keys(GROUP_LABEL).filter((g) => m.has(g)).map((g) => ({ key: g, label: GROUP_LABEL[g], items: m.get(g)! }));
  }, [visible]);

  const flat = groups.flatMap((g) => g.items);
  function onListKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const i = flat.findIndex((a) => a.slug === area?.slug);
    const next = flat[(i + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length];
    setSelected(next.slug);
    document.getElementById(`area-btn-${next.slug}`)?.focus();
  }


  return (
    <div className="flex flex-col gap-6">
      <div role="radiogroup" aria-label="Escolha o gênero" className="relative mx-auto grid w-full max-w-xs grid-cols-2 rounded-full bg-white p-1 shadow-sm ring-1 ring-line">
        <span
          aria-hidden="true"
          className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-brand transition-transform duration-500 ease-[cubic-bezier(.2,.8,.2,1)]"
          style={{ transform: gender === "MALE" ? "translateX(100%)" : "none" }}
        />
        {(["FEMALE", "MALE"] as const).map((g) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={gender === g}
            onClick={() => changeGender(g)}
            className={`relative z-10 rounded-full py-2.5 text-sm font-bold transition-colors ${gender === g ? "text-white" : "text-ink"}`}
          >
            {g === "FEMALE" ? "Mulher" : "Homem"}
          </button>
        ))}
      </div>

      <div className={`grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:gap-10 ${compact ? "" : "items-start"}`}>
        {/* Ilustração: no celular fica fixa no topo enquanto a lista rola */}
        <div className="sticky top-16 z-10 order-first -mx-4 bg-bg/90 px-4 pt-2 pb-3 backdrop-blur md:order-last md:top-28 md:mx-0 md:bg-transparent md:p-0 md:backdrop-blur-none">
          <div className="card relative overflow-hidden p-3 md:p-6">
            <div className="blob -top-24 -right-24 size-64 bg-brand/10" aria-hidden="true" />
            <div className="blob -bottom-24 -left-20 size-56 bg-accent/15" aria-hidden="true" style={{ animationDelay: "-6s" }} />
            <div className="relative flex items-stretch gap-3 md:block">
              <div style={{ perspective: 800 }} className="w-[38%] shrink-0 md:w-auto">
                <div ref={stageRef}>
                  <div ref={flipRef}>
                    <BodyFigure gender={gender} side={side} active={active} className="mx-auto h-[34vh] w-auto md:h-[min(52vh,500px)]" />
                  </div>
                </div>
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-center md:mt-4">
                <button type="button" onClick={() => flip()} className="mb-2 inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand md:absolute md:top-0 md:right-0">
                  <RotateCcw className="size-3.5" /> Girar ({side === "front" ? "ver costas" : "ver frente"})
                </button>
                {area && (
                  <div key={area.slug} className="animate-[fadeUp_.5s_ease]">
                    <p className="font-heading text-3xl text-brand md:text-4xl">{area.name}</p>
                    <p className="mt-1 text-sm text-muted md:text-base">{area.description}</p>
                    <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                      <div className="rounded-xl bg-bg p-2.5">
                        <dt className="text-xs text-muted">Sessões (média)</dt>
                        <dd className="font-bold break-words">{area.avgSessions || "[PREENCHER]"}</dd>
                      </div>
                      <div className="rounded-xl bg-bg p-2.5">
                        <dt className="text-xs text-muted">Preço</dt>
                        <dd className="font-bold break-words">{brl(area.priceCents)}</dd>
                      </div>
                    </dl>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Link href={area.productSlug ? `/loja/produto/${area.productSlug}` : "/loja?cat=pacotes"} className="btn btn-accent !px-4 !py-2 text-sm">
                        Ver pacote na loja
                      </Link>
                      <Link href="/avaliacao" className="btn btn-ghost !px-4 !py-2 text-sm text-brand">
                        Avaliação grátis
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div onKeyDown={onListKey} className={compact ? "max-h-[520px] overflow-auto pr-1" : ""} data-lenis-prevent={compact ? "" : undefined}>
          {groups.map((g) => (
            <section key={g.key} className="mb-5" aria-labelledby={`grp-${g.key}`}>
              <h3 id={`grp-${g.key}`} className="mb-2 text-lg text-muted">
                {g.label}
              </h3>
              <ul className="flex flex-wrap gap-2">
                {g.items.map((a) => {
                  const isOn = a.slug === area?.slug;
                  return (
                    <li key={a.slug}>
                      <button
                        id={`area-btn-${a.slug}`}
                        type="button"
                        aria-pressed={isOn}
                        onClick={() => setSelected(a.slug)}
                        className={`rounded-full border-[1.5px] px-4 py-2 text-sm font-semibold transition-all duration-300 ${
                          isOn ? "scale-105 border-accent bg-accent text-ink shadow-md" : "border-line bg-white hover:border-brand hover:text-brand"
                        }`}
                      >
                        {a.name}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {area ? `Área selecionada: ${area.name}` : ""}
      </p>
    </div>
  );
}
