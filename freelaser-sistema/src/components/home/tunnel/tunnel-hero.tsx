"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { criarCena, Z_DESTAQUES } from "./scene";
import "./tunnel.css";

gsap.registerPlugin(ScrollTrigger);

export type Caso = { nome: string; linha: string; resumo: string; imagem: string; href: string };
type Props = {
  paredes: string[];
  ctaCaso: string;
  linha1: string;
  linha2: string;
  logo: string;
  rotuloEsq: string;
  rotuloDir: string;
  casos: Caso[];
  fimTitulo: string;
  ctaLabel: string;
  ctaHref: string;
};

/** Abertura: túnel 3D de fotos. O scroll leva a câmera para dentro; cada destaque sai da parede e vira a abertura do serviço. */
export function TunnelHero({ paredes, ctaCaso, linha1, linha2, logo, rotuloEsq, rotuloDir, casos, fimTitulo, ctaLabel, ctaHref }: Props) {
  const secRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lista = casos.slice(0, 4);

  useEffect(() => {
    const sec = secRef.current!;
    const reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fundo = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim() || "#fbfbfd";
    const cena = criarCena(canvasRef.current!, { reduzido, fundo, destaques: lista.map((c) => c.imagem), paredes });
    const { estado } = cena;
    gsap.ticker.add(cena.quadro);

    const ctx = gsap.context(() => {
      const intro = sec.querySelectorAll(".tn-frase, .tn-halo, .tn-logo, .tn-rot");
      const casosEl = Array.from(sec.querySelectorAll<HTMLElement>(".tn-caso"));
      const barra = sec.querySelector(".tn-progresso span");
      const tl = gsap.timeline({
        defaults: { ease: "none" },
        onUpdate: cena.marcar,
        scrollTrigger: {
          trigger: sec,
          start: "top top",
          end: () => "+=" + innerHeight * 11,
          pin: true,
          scrub: reduzido ? true : 0.6,
          invalidateOnRefresh: true,
          onUpdate: (st) => gsap.set(barra, { scaleX: st.progress }),
        },
      });
      tl.to(intro, { y: -30, autoAlpha: 0, duration: 0.9 }, 0);
      let z = 6;
      Z_DESTAQUES.slice(0, lista.length).forEach((zd, k) => {
        const ate = zd + 10;
        tl.to(estado, { camZ: ate, duration: (z - ate) / 9 });
        const obj = { p: 0 };
        tl.to(obj, { p: 1, duration: 1.3, ease: "power2.inOut", onUpdate: () => { estado.puxar[k] = obj.p; } })
          .to(estado, { camZ: () => zd + cena.distCobrir(), duration: 1.3, ease: "power2.inOut" }, "<");
        const el = casosEl[k];
        const itens = el.querySelectorAll(".tn-item");
        const link = el.querySelector("a");
        tl.set(el, { visibility: "visible" })
          .fromTo(itens, { y: 24, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.45, stagger: 0.06, ease: "power2.out" })
          .call(() => link?.setAttribute("tabindex", "0"))
          .to({}, { duration: 1 })
          .call(() => link?.setAttribute("tabindex", "-1"))
          .to(itens, { y: -12, autoAlpha: 0, duration: 0.3 })
          .set(el, { visibility: "hidden" })
          .to(estado, { camZ: zd - 0.6, duration: 0.9, ease: "power2.in" })
          .set(obj, { p: 0, onComplete: () => { estado.puxar[k] = 0; }, onReverseComplete: () => { estado.puxar[k] = 1; } });
        z = zd - 0.6;
      });
      tl.to(estado, { camZ: -88, duration: (z + 88) / 9 })
        .fromTo(sec.querySelector(".tn-fim"), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6, ease: "power2.out" }, "-=0.5")
        .to({}, { duration: 0.6 });
    }, sec);

    const refresh = () => ScrollTrigger.refresh();
    document.fonts?.ready.then(refresh);
    return () => {
      ctx.revert();
      gsap.ticker.remove(cena.quadro);
      cena.destruir();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    // a div de fora é do React; o GSAP envolve só a seção de dentro ao prender (evita erro ao trocar de página)
    <div className="tn-wrap">
    <section ref={secRef} className="tn" aria-label="Freelaser Clinic">
      <canvas ref={canvasRef} className="tn-canvas" aria-hidden="true" />
      <div className="tn-intro">
        <div className="tn-halo" aria-hidden="true" />
        <h1 className="tn-frase">
          {linha1}
          {linha2 && <br />}
          {linha2}
        </h1>
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="tn-logo" src={logo} alt="" aria-hidden="true" />
      <div className="tn-rotulos">
        <span className="tn-rot tn-rot--a">{rotuloEsq}</span>
        <span className="tn-rot tn-rot--b">{rotuloDir}</span>
      </div>
      {lista.map((c, i) => (
        <article key={i} className="tn-caso" aria-label={c.nome}>
          <div className="tn-nevoa" />
          <p className="tn-num tn-item">{String(i + 1).padStart(2, "0")} / {String(lista.length).padStart(2, "0")}</p>
          <div className="tn-pe">
            <div>
              <p className="tn-linha tn-item">{c.linha}</p>
              <h2 className="tn-nome tn-item">{c.nome}</h2>
              <p className="tn-resumo tn-item">{c.resumo}</p>
            </div>
            <Link href={c.href} className="tn-pilula tn-item" tabIndex={-1}>
              {ctaCaso}
            </Link>
          </div>
        </article>
      ))}
      <div className="tn-fim">
        <p>{fimTitulo}</p>
        <Link href={ctaHref} className="btn btn-accent text-lg">
          {ctaLabel}
        </Link>
      </div>
      <div className="tn-progresso" aria-hidden="true">
        <span />
      </div>
    </section>
    </div>
  );
}
