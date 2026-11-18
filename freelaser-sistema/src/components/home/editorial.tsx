"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./editorial.css";

gsap.registerPlugin(ScrollTrigger);
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ------------------------------------------------------------------ */
/* Manifesto com marginália                                            */
/* Texto: {1:palavra} e {2:palavra} viram fotos na linha; [palavra]     */
/* marca a âncora de cada nota (na ordem das notas).                    */
/* ------------------------------------------------------------------ */
type Nota = { title: string; text: string };
export function ManifestoMargem({ kicker, text, fotos, notas, rodape }: { kicker: string; text: string; fotos: string[]; notas: Nota[]; rodape?: string }) {
  const ref = useRef<HTMLElement>(null);
  const tokens = text.split(/(\{\d:[^}]+\}|\[[^\]]+\]|\s+)/).filter(Boolean);
  let ancora = 0;

  useEffect(() => {
    const sec = ref.current!;
    const svg = sec.querySelector<SVGSVGElement>(".mg-fios")!;
    const palavras = Array.from(sec.querySelectorAll<HTMLElement>(".mg-p"));
    const notasEl = Array.from(sec.querySelectorAll<HTMLElement>(".mg-nota"));
    const margem = sec.querySelector<HTMLElement>(".mg-margem")!;
    const rm = reduced();
    let tls: gsap.core.Timeline[] = [];

    const desenhar = () => {
      tls.forEach((t) => t.scrollTrigger?.kill()); tls = [];
      svg.innerHTML = "";
      if (matchMedia("(max-width: 767px)").matches) { notasEl.forEach((n) => { n.style.top = ""; gsap.set(n, { autoAlpha: 1, x: 0 }); }); return; }
      const base = sec.getBoundingClientRect();
      const mr = margem.getBoundingClientRect();
      sec.querySelectorAll<HTMLElement>(".mg-ancora").forEach((a) => {
        const i = Number(a.dataset.i);
        const nota = notasEl[i];
        if (!nota) return;
        const pa = a.getBoundingClientRect();
        const linha = palavras.map((p) => p.getBoundingClientRect()).filter((r) => Math.abs(r.top - pa.top) < 6);
        const x1 = Math.max(...linha.map((r) => r.right)) - base.left + 14;
        const y = pa.top + pa.height * 0.55 - base.top;
        const x2 = mr.left - base.left + 1;
        nota.style.top = `${y - (mr.top - base.top)}px`;
        const dx = x2 - x1;
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("d", `M${x1} ${y} C ${x1 + dx * 0.35} ${y + 34}, ${x2 - dx * 0.35} ${y + 34}, ${x2} ${y}`);
        svg.appendChild(path);
        const L = path.getTotalLength();
        path.style.strokeDasharray = `${L}`;
        if (rm) { path.style.strokeDashoffset = "0"; gsap.set(nota, { autoAlpha: 1 }); return; }
        gsap.set(path, { strokeDashoffset: L });
        gsap.set(nota, { autoAlpha: 0, x: -8 });
        tls.push(gsap.timeline({ scrollTrigger: { trigger: a, start: "top 78%", end: "top 50%", scrub: 0.5 } })
          .to(path, { strokeDashoffset: 0, ease: "none", duration: 1 })
          .to(nota, { autoAlpha: 1, x: 0, duration: 0.3 }, ">-0.05"));
      });
    };

    const ctx = gsap.context(() => {
      if (rm) return;
      gsap.from(palavras, { yPercent: 45, autoAlpha: 0, duration: 0.7, stagger: 0.022, ease: "power3.out", scrollTrigger: { trigger: sec.querySelector(".mg-texto"), start: "top 80%" } });
      gsap.from(sec.querySelectorAll(".mg-tons span"), { scale: 0, y: 10, duration: 0.5, stagger: 0.06, ease: "back.out(3)", scrollTrigger: { trigger: sec.querySelector(".mg-tons"), start: "top 92%" } });
    }, sec);
    desenhar();
    const onRefresh = () => desenhar();
    ScrollTrigger.addEventListener("refresh", onRefresh);
    document.fonts?.ready.then(() => ScrollTrigger.refresh());
    return () => { ScrollTrigger.removeEventListener("refresh", onRefresh); tls.forEach((t) => t.scrollTrigger?.kill()); ctx.revert(); };
  }, []);

  return (
    <section ref={ref} className="mg" aria-label={kicker}>
      <div className="mg-col">
        <p className="mg-kicker">{kicker}</p>
        <p className="mg-texto">
          {tokens.map((t, k) => {
            if (/^\s+$/.test(t)) return " ";
            const f = t.match(/^\{(\d):([^}]+)\}$/);
            if (f) {
              const src = fotos[Number(f[1]) - 1];
              return (
                <span key={k} className="mg-p">
                  <span className="mg-foto" role="img" aria-label={f[2]}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {src ? <img src={src} alt="" loading="lazy" /> : null}
                  </span>
                </span>
              );
            }
            const a = t.match(/^\[([^\]]+)\]$/);
            if (a) {
              const i = ancora++;
              return <span key={k} className="mg-p"><i className="mg-ancora" data-i={i} />{a[1]}</span>;
            }
            return <span key={k} className="mg-p">{t}</span>;
          })}
        </p>
        <div className="mg-tons" aria-label="Todos os tons de pele">
          {["#f1d6c2", "#dcae88", "#b98058", "#8f5d3e", "#603e29", "#3a241a"].map((c) => <span key={c} style={{ background: c }} />)}
          {rodape && <small>{rodape}</small>}
        </div>
      </div>
      <aside className="mg-margem" aria-label="Em números">
        {notas.map((n, i) => (
          <p key={i} className="mg-nota"><span className="mg-ponto" />{n.title}</p>
        ))}
      </aside>
      <svg className="mg-fios" aria-hidden="true" />
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Como funciona: tira de filme presa                                  */
/* ------------------------------------------------------------------ */
const grade = () => {
  const l: React.ReactNode[] = [];
  for (let x = 25; x < 300; x += 25) l.push(<line key={`x${x}`} x1={x} y1={0} x2={x} y2={400} />);
  for (let y = 25; y < 400; y += 25) l.push(<line key={`y${y}`} x1={0} y1={y} x2={300} y2={y} />);
  return l;
};
function QuadroF() {
  return (
    <svg viewBox="0 0 300 400" role="img" aria-label="O f da Freelaser sobre a grade de construção">
      <rect width="300" height="400" fill="#faf8fa" />
      <g stroke="#c9bcc9" strokeWidth=".5" fill="none">
        {grade()}
        <circle cx="200" cy="105" r="45" /><circle cx="110" cy="300" r="55" /><circle cx="150" cy="200" r="120" />
        <line x1="0" y1="200" x2="300" y2="200" strokeDasharray="3 3" /><line x1="150" y1="0" x2="150" y2="400" strokeDasharray="3 3" />
      </g>
      <g fill="none" strokeWidth="16" strokeLinecap="round">
        <path d="M58 318 C 92 372, 160 362, 158 270 L 156 140 C 154 82, 205 52, 246 86" stroke="var(--brand)" />
        <path d="M100 196 H 224" stroke="var(--accent)" />
      </g>
    </svg>
  );
}
export function MetodoTira({ title, etapas, imagens }: { title: string; etapas: Nota[]; imagens: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [ativo, setAtivo] = useState(0);
  const quadros = [imagens[0], "svg", imagens[1], imagens[2]];

  useEffect(() => {
    const fixo = ref.current!;
    const janela = fixo.querySelector<HTMLElement>(".mt-janela")!;
    const tira = fixo.querySelector<HTMLElement>(".mt-tira")!;
    const fio = fixo.querySelector(".mt-fio span");
    const desloc = (f: number) => {
      const qs = tira.children.length;
      const W = janela.clientWidth, q = (tira.children[0] as HTMLElement).offsetWidth, total = q * qs;
      if (total <= W) return (W - total) / 2;
      return Math.min(0, Math.max(W - total, W / 2 - q * (0.5 + f * (qs - 1))));
    };
    const st = ScrollTrigger.create({
      trigger: fixo, start: "top top", end: () => "+=" + innerHeight * 2.6, pin: true, scrub: 0.5, invalidateOnRefresh: true,
      onUpdate: (s) => { gsap.set(tira, { x: desloc(s.progress) }); gsap.set(fio, { scaleX: s.progress }); setAtivo(Math.min(3, Math.round(s.progress * 3))); },
      onRefresh: (s) => gsap.set(tira, { x: desloc(s.progress) }),
    });
    return () => st.kill();
  }, []);

  return (
    <section aria-labelledby="mt-t">
      <div ref={ref} className="mt">
        <h2 id="mt-t" className="mt-titulo">{title}</h2>
        <div className="mt-janela">
          <div className="mt-tira">
            {quadros.map((q, i) => (
              <figure key={i} className={`mt-q${i === ativo ? " is-ativo" : ""}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {q === "svg" ? <QuadroF /> : q ? <img src={q} alt={etapas[i]?.title ?? ""} loading="lazy" /> : null}
              </figure>
            ))}
          </div>
        </div>
        <div className="mt-regua">
          <div className="mt-fio"><span /></div>
          <ol>
            {etapas.slice(0, 4).map((e, i) => (
              <li key={i} className={`mt-etapa${i === ativo ? " is-ativa" : ""}`} aria-current={i === ativo ? "step" : undefined}>
                <i /><b>{String(i + 1).padStart(2, "0")} {e.title}</b><span>{e.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Índice de áreas: tabela tipográfica + foto que segue o cursor        */
/* ------------------------------------------------------------------ */
export type AreaLinha = { slug: string; nome: string; publico: string; grupo: string; grupoNome: string; foto: string };
export function IndiceAreas({ title, areas, filtros, ctaHref }: { title: string; areas: AreaLinha[]; filtros: [string, string][]; ctaHref: string }) {
  const ref = useRef<HTMLElement>(null);
  const [filtro, setFiltro] = useState("todos");
  const visiveis = areas.filter((a) => filtro === "todos" || a.grupo === filtro);

  useEffect(() => { ScrollTrigger.refresh(); }, [filtro]);

  useEffect(() => {
    const sec = ref.current!;
    const box = sec.querySelector<HTMLElement>(".ix-flutua")!;
    const img = box.querySelector("img")!;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const dur = reduced() ? 0.01 : 0.55;
    const qx = gsap.quickTo(box, "x", { duration: dur, ease: "power3" });
    const qy = gsap.quickTo(box, "y", { duration: dur, ease: "power3" });
    let dentro = false;
    const lista = sec.querySelector<HTMLElement>(".ix-lista")!;
    const mostrar = (el: HTMLElement, x: number, y: number) => {
      const src = el.dataset.foto!;
      if (img.getAttribute("src") !== src) img.setAttribute("src", src);
      if (!dentro) { gsap.set(box, { x, y }); qx(x); qy(y); dentro = true; }
      gsap.to(box, { scale: 1, opacity: 1, rotation: (Math.random() - 0.5) * 10, duration: reduced() ? 0 : 0.4, ease: "power3.out", overwrite: "auto" });
    };
    const esconder = () => { dentro = false; gsap.to(box, { scale: 0.6, opacity: 0, duration: 0.3, ease: "power2.in", overwrite: "auto" }); };
    const over = (e: PointerEvent) => { const a = (e.target as HTMLElement).closest<HTMLElement>(".ix-a"); if (a) mostrar(a, e.clientX + 140, e.clientY - box.offsetHeight / 2); };
    const move = (e: PointerEvent) => { qx(e.clientX + 140); qy(e.clientY - box.offsetHeight / 2); };
    const focus = (e: FocusEvent) => { const a = (e.target as HTMLElement).closest<HTMLElement>(".ix-a"); if (!a) return; const r = a.getBoundingClientRect(); mostrar(a, r.left + r.width * 0.55, r.top + r.height / 2 - box.offsetHeight / 2); };
    lista.addEventListener("pointerover", over);
    lista.addEventListener("pointermove", move);
    lista.addEventListener("pointerleave", esconder);
    lista.addEventListener("focusin", focus);
    lista.addEventListener("focusout", esconder);
    return () => { lista.removeEventListener("pointerover", over); lista.removeEventListener("pointermove", move); lista.removeEventListener("pointerleave", esconder); lista.removeEventListener("focusin", focus); lista.removeEventListener("focusout", esconder); };
  }, []);

  return (
    <section ref={ref} className="ix" id="areas" aria-labelledby="ix-t">
      <div className="ix-topo">
        <h2 id="ix-t" className="ix-titulo">{title}</h2>
        <div className="ix-filtros" role="group" aria-label="Filtrar por região">
          {[["todos", "Todas"] as [string, string], ...filtros].map(([k, t]) => (
            <button key={k} type="button" className={`ix-f${filtro === k ? " is-on" : ""}`} aria-pressed={filtro === k} onClick={() => setFiltro(k)}>{t}</button>
          ))}
        </div>
      </div>
      <ul className="ix-lista">
        {visiveis.map((a) => (
          <li key={a.slug}>
            <Link href={`${ctaHref}`} className="ix-a" data-foto={a.foto}>
              <span className="ix-faixa" aria-hidden="true" />
              <span className="ix-c ix-n">{String(areas.indexOf(a) + 1).padStart(2, "0")}</span>
              <span className="ix-c ix-nome">{a.nome}</span>
              <span className="ix-c ix-pub">{a.publico}</span>
              <span className="ix-c ix-reg">{a.grupoNome}</span>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="ix-mini" src={a.foto} alt="" loading="lazy" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="ix-conta" aria-live="polite">{visiveis.length} de {areas.length} áreas · avaliação grátis em qualquer unidade</p>
      <div className="ix-flutua" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img alt="" />
      </div>
    </section>
  );
}

