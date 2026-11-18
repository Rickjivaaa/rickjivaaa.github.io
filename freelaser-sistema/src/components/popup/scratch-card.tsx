"use client";

import { useEffect, useRef, useState } from "react";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Confete violeta/laranja em um canvas temporário. */
export function confetti() {
  if (reduced()) return;
  const c = document.createElement("canvas");
  c.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:100";
  c.width = innerWidth;
  c.height = innerHeight;
  document.body.appendChild(c);
  const ctx = c.getContext("2d")!;
  const colors = ["#990099", "#FF9011", "#ffffff", "#c04bc0", "#ffb35c"];
  const parts = Array.from({ length: 160 }, () => ({
    x: innerWidth / 2,
    y: innerHeight / 2,
    vx: (Math.random() - 0.5) * 16,
    vy: Math.random() * -14 - 4,
    s: Math.random() * 8 + 4,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.3,
    c: colors[(Math.random() * colors.length) | 0],
  }));
  let frame = 0;
  const tick = () => {
    ctx.clearRect(0, 0, c.width, c.height);
    for (const p of parts) {
      p.vy += 0.35;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.c;
      ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      ctx.restore();
    }
    if (++frame < 160) requestAnimationFrame(tick);
    else c.remove();
  };
  tick();
}

/** Som curto opcional (Web Audio, sem arquivos). */
export function chime() {
  try {
    const ac = new AudioContext();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.frequency.value = f;
      o.type = "triangle";
      g.gain.setValueAtTime(0.0001, ac.currentTime + i * 0.09);
      g.gain.exponentialRampToValueAtTime(0.15, ac.currentTime + i * 0.09 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + i * 0.09 + 0.35);
      o.connect(g).connect(ac.destination);
      o.start(ac.currentTime + i * 0.09);
      o.stop(ac.currentTime + i * 0.09 + 0.4);
    });
  } catch {
    /* sem áudio */
  }
}

/**
 * Raspadinha: a camada de "tinta" é um canvas por cima do prêmio.
 * `onStart` é chamado no primeiro toque (o sorteio acontece no servidor nesse momento).
 * `revealed` libera a revelação total quando o resultado já chegou.
 */
export function ScratchCard({ children, ready, onStart, onDone }: { children: React.ReactNode; ready: boolean; onStart: () => void; onDone: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [started, setStarted] = useState(false);
  const [cleared, setCleared] = useState(false);
  const wantsClear = useRef(false);

  useEffect(() => {
    const cv = canvas.current!;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    const { width, height } = cv.getBoundingClientRect();
    cv.width = width * dpr;
    cv.height = height * dpr;
    const ctx = cv.getContext("2d")!;
    ctx.scale(dpr, dpr);
    const g = ctx.createLinearGradient(0, 0, width, height);
    g.addColorStop(0, "#990099");
    g.addColorStop(1, "#FF9011");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(255,255,255,.18)";
    for (let i = 0; i < 40; i++) ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2);
    ctx.fillStyle = "#fff";
    ctx.font = "700 22px Oswald, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("RASPE AQUI ✦", width / 2, height / 2 + 8);
  }, []);

  const clearAll = () => {
    if (cleared) return;
    setCleared(true);
    onDone();
  };

  useEffect(() => {
    if (ready && wantsClear.current) clearAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  function scratch(e: React.PointerEvent<HTMLCanvasElement>) {
    if (e.type === "pointermove" && e.buttons !== 1 && e.pointerType === "mouse") return;
    const cv = canvas.current!;
    if (!started) {
      setStarted(true);
      onStart();
    }
    const r = cv.getBoundingClientRect();
    const ctx = cv.getContext("2d")!;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(e.clientX - r.left, e.clientY - r.top, 22, 0, Math.PI * 2);
    ctx.fill();
    // mede a área raspada de vez em quando
    if (Math.random() < 0.15) {
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
      let clear = 0;
      for (let i = 3; i < d.length; i += 64) if (d[i] === 0) clear++;
      if (clear / (d.length / 64) > 0.45) {
        wantsClear.current = true;
        if (ready) clearAll();
      }
    }
  }

  return (
    <div className="relative mx-auto aspect-[16/10] w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-inner ring-1 ring-line select-none">
      <div className="absolute inset-0 grid place-items-center p-6 text-center">{children}</div>
      <canvas
        ref={canvas}
        className={`absolute inset-0 size-full touch-none transition-opacity duration-700 ${cleared ? "pointer-events-none opacity-0" : "cursor-grab"}`}
        onPointerDown={(e) => {
          (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
          scratch(e);
        }}
        onPointerMove={scratch}
        aria-hidden="true"
      />
      {!cleared && (
        <button
          type="button"
          onClick={() => {
            if (!started) {
              setStarted(true);
              onStart();
            }
            wantsClear.current = true;
            if (ready) clearAll();
          }}
          className="absolute right-2 bottom-2 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-brand"
        >
          Revelar sem raspar
        </button>
      )}
    </div>
  );
}
