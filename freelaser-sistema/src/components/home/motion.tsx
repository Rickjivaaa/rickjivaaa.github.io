"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { BodyFigure } from "@/components/body-map/body-figure";

gsap.registerPlugin(ScrollTrigger);
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Título que entra palavra por palavra, de baixo para cima. */
export function SplitTitle({ text, className, as: Tag = "h1" }: { text: string; className?: string; as?: "h1" | "h2" }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (reduced() || !ref.current) return;
    const words = ref.current.querySelectorAll(".w > span");
    gsap.fromTo(words, { yPercent: 110, rotate: 4 }, { yPercent: 0, rotate: 0, duration: 1.1, ease: "expo.out", stagger: 0.08, delay: 0.15 });
  }, []);
  return (
    <Tag ref={ref} className={className} aria-label={text}>
      {text.split(" ").map((w, i, all) => (
        <span key={i}>
          <span aria-hidden="true" className="w inline-block overflow-hidden pb-[0.06em] align-bottom">
            <span className="inline-block">{w}</span>
          </span>
          {i < all.length - 1 && " "}
        </span>
      ))}
    </Tag>
  );
}

/** Blobs que seguem levemente o mouse. */
export function HeroBlobs() {
  const a = useRef<HTMLDivElement>(null);
  const b = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (reduced()) return;
    const move = (e: PointerEvent) => {
      const x = e.clientX / window.innerWidth - 0.5;
      const y = e.clientY / window.innerHeight - 0.5;
      gsap.to(a.current, { x: x * 60, y: y * 40, duration: 1.2, ease: "power3.out" });
      gsap.to(b.current, { x: x * -50, y: y * -30, duration: 1.4, ease: "power3.out" });
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);
  return (
    <>
      <div ref={a} className="absolute -top-32 -left-32 size-[34rem]" aria-hidden="true">
        <div className="blob inset-0 bg-brand/15" />
      </div>
      <div ref={b} className="absolute right-[-10rem] bottom-[-6rem] size-[30rem]" aria-hidden="true">
        <div className="blob inset-0 bg-accent/25" style={{ animationDelay: "-5s" }} />
      </div>
    </>
  );
}

/** Texto que "acende" palavra por palavra conforme a rolagem. */
export function ScrubText({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const words = ref.current.querySelectorAll("span");
    if (reduced()) {
      gsap.set(words, { opacity: 1 });
      return;
    }
    const t = gsap.fromTo(words, { opacity: 0.12 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: ref.current, start: "top 80%", end: "bottom 45%", scrub: true } });
    return () => {
      t.scrollTrigger?.kill();
      t.kill();
    };
  }, []);
  return (
    <p ref={ref} className={className}>
      {text.split(" ").map((w, i) => (
        <span key={i}>{w} </span>
      ))}
    </p>
  );
}

/** Número que conta ao aparecer na tela. */
export function CountUp({ to, suffix = "" }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced()) {
      el.textContent = `${to}${suffix}`;
      return;
    }
    const o = { v: 0 };
    const t = gsap.to(o, { v: to, duration: 1.8, ease: "power2.out", scrollTrigger: { trigger: el, start: "top 85%" }, onUpdate: () => (el.textContent = `${Math.round(o.v)}${suffix}`) });
    return () => {
      t.scrollTrigger?.kill();
      t.kill();
    };
  }, [to, suffix]);
  return <span ref={ref}>0{suffix}</span>;
}

/** Faixa horizontal que desliza com a rolagem. */
export function ScrollRow({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // no celular a faixa é rolada com o dedo; o deslize automático fica só no computador
    if (reduced() || !ref.current || window.matchMedia("(max-width: 767px)").matches) return;
    const t = gsap.fromTo(ref.current, { xPercent: 8 }, { xPercent: -8, ease: "none", scrollTrigger: { trigger: ref.current, start: "top bottom", end: "bottom top", scrub: true } });
    return () => {
      t.scrollTrigger?.kill();
      t.kill();
    };
  }, []);
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

/** Prévia do mapa do corpo: alterna sozinho entre algumas áreas. */
export function MapTeaser({ items }: { items: { name: string; regions: string[] }[] }) {
  const [i, setI] = useState(0);
  const [gender, setGender] = useState<"FEMALE" | "MALE">("FEMALE");
  useEffect(() => {
    if (!items.length) return;
    const id = setInterval(() => {
      setI((n) => {
        const next = (n + 1) % items.length;
        if (next === 0) setGender((g) => (g === "FEMALE" ? "MALE" : "FEMALE"));
        return next;
      });
    }, 1800);
    return () => clearInterval(id);
  }, [items.length]);
  const cur = items[i];
  return (
    <div className="relative flex flex-col items-center">
      <BodyFigure gender={gender} side="front" active={cur?.regions ?? []} className="h-[440px] w-auto max-w-full drop-shadow-xl" />
      <p key={cur?.name} className="font-heading absolute bottom-6 rounded-full bg-white px-5 py-2 text-2xl text-brand shadow-lg animate-[fadeUp_.4s_ease]" aria-live="off">
        {cur?.name}
      </p>
    </div>
  );
}
