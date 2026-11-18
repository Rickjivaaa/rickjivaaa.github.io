"use client";

import { useId } from "react";

export type FigureGender = "FEMALE" | "MALE";
export type FigureSide = "front" | "back";

/** Todas as regiões desenhadas. O admin associa áreas a estes ids. */
export const REGIONS: { id: string; label: string; side: FigureSide; only?: FigureGender }[] = [
  { id: "f-face", label: "Rosto", side: "front" },
  { id: "f-chest", label: "Peito", side: "front" },
  { id: "f-breast-l", label: "Seio esq.", side: "front", only: "FEMALE" },
  { id: "f-breast-r", label: "Seio dir.", side: "front", only: "FEMALE" },
  { id: "f-areola-l", label: "Aréola esq.", side: "front", only: "FEMALE" },
  { id: "f-areola-r", label: "Aréola dir.", side: "front", only: "FEMALE" },
  { id: "f-intermamas", label: "Intermamas", side: "front", only: "FEMALE" },
  { id: "f-abdomen", label: "Abdômen", side: "front" },
  { id: "f-linha-alba", label: "Linha alba", side: "front" },
  { id: "f-armpit-l", label: "Axila esq.", side: "front" },
  { id: "f-armpit-r", label: "Axila dir.", side: "front" },
  { id: "f-upperarm-l", label: "Braço esq.", side: "front" },
  { id: "f-upperarm-r", label: "Braço dir.", side: "front" },
  { id: "f-forearm-l", label: "Antebraço esq.", side: "front" },
  { id: "f-forearm-r", label: "Antebraço dir.", side: "front" },
  { id: "f-hand-l", label: "Mão esq.", side: "front" },
  { id: "f-hand-r", label: "Mão dir.", side: "front" },
  { id: "f-bikini-l", label: "Virilha (lateral esq.)", side: "front" },
  { id: "f-bikini-r", label: "Virilha (lateral dir.)", side: "front" },
  { id: "f-groin", label: "Virilha (centro)", side: "front" },
  { id: "f-intimate", label: "Região íntima", side: "front" },
  { id: "f-thigh-l", label: "Coxa esq. (frente)", side: "front" },
  { id: "f-thigh-r", label: "Coxa dir. (frente)", side: "front" },
  { id: "f-knee-l", label: "Joelho esq.", side: "front" },
  { id: "f-knee-r", label: "Joelho dir.", side: "front" },
  { id: "f-shin-l", label: "Canela esq.", side: "front" },
  { id: "f-shin-r", label: "Canela dir.", side: "front" },
  { id: "f-foot-l", label: "Pé esq.", side: "front" },
  { id: "f-foot-r", label: "Pé dir.", side: "front" },
  { id: "b-nape", label: "Nuca", side: "back" },
  { id: "b-back", label: "Costas", side: "back" },
  { id: "b-lower-back", label: "Lombar", side: "back" },
  { id: "b-glutes", label: "Glúteos", side: "back" },
  { id: "b-upperarm-l", label: "Braço esq. (trás)", side: "back" },
  { id: "b-upperarm-r", label: "Braço dir. (trás)", side: "back" },
  { id: "b-forearm-l", label: "Antebraço esq. (trás)", side: "back" },
  { id: "b-forearm-r", label: "Antebraço dir. (trás)", side: "back" },
  { id: "b-thigh-l", label: "Coxa esq. (trás)", side: "back" },
  { id: "b-thigh-r", label: "Coxa dir. (trás)", side: "back" },
  { id: "b-knee-l", label: "Joelho esq. (trás)", side: "back" },
  { id: "b-knee-r", label: "Joelho dir. (trás)", side: "back" },
  { id: "b-calf-l", label: "Panturrilha esq.", side: "back" },
  { id: "b-calf-r", label: "Panturrilha dir.", side: "back" },
];

export const sideOf = (region: string): FigureSide => (region.startsWith("b-") ? "back" : "front");

const DIM = {
  FEMALE: { sh: 40, waist: 26, hip: 40, arm: [19, 16, 14], thigh: 34, knee: 28, shin: 23 },
  MALE: { sh: 50, waist: 35, hip: 35, arm: [24, 20, 16], thigh: 34, knee: 29, shin: 26 },
};

const C = 120; // eixo central

function torsoPath(sh: number, waist: number, hip: number) {
  const r = (dx: number) => C + dx;
  const l = (dx: number) => C - dx;
  return [
    `M ${l(sh - 8)} 106`,
    `Q ${C} 98 ${r(sh - 8)} 106`,
    `Q ${r(sh + 2)} 110 ${r(sh)} 130`,
    `C ${r(sh - 4)} 162 ${r(waist)} 180 ${r(waist)} 205`,
    `C ${r(waist)} 232 ${r(hip)} 246 ${r(hip)} 270`,
    `C ${r(hip)} 286 ${r(hip - 6)} 298 ${r(12)} 306`,
    `Q ${C} 312 ${l(12)} 306`,
    `C ${l(hip - 6)} 298 ${l(hip)} 286 ${l(hip)} 270`,
    `C ${l(hip)} 246 ${l(waist)} 232 ${l(waist)} 205`,
    `C ${l(waist)} 180 ${l(sh - 4)} 162 ${l(sh)} 130`,
    `Q ${l(sh + 2)} 110 ${l(sh - 8)} 106 Z`,
  ].join(" ");
}

type Props = {
  gender: FigureGender;
  side: FigureSide;
  active?: Set<string> | string[];
  /** Admin: clicar numa região. */
  onRegionClick?: (id: string) => void;
  className?: string;
  title?: string;
};

export function BodyFigure({ gender, side, active, onRegionClick, className, title }: Props) {
  const uid = "bm" + useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const on = active instanceof Set ? active : new Set(active ?? []);
  const d = DIM[gender];
  const front = side === "front";
  const p = front ? "f" : "b";

  // Pontos dos membros, lado esquerdo da imagem; o direito é espelhado.
  const sx = C - d.sh + 7;
  const arm = { s: [sx, 120], e: [sx - 15, 208], w: [sx - 25, 290], h: [sx - 28, 326] };
  const tx = C - 18;
  const leg = { t: [tx, 284], k: [tx - 2, 392], k2: [tx - 3, 422], a: [tx - 4, 506] };

  const cls = (id: string, extra = "") => `rg ${extra} ${on.has(id) ? "on" : ""} ${onRegionClick ? "cursor-pointer" : ""}`;
  const handlers = (id: string) =>
    onRegionClick
      ? {
          onClick: () => onRegionClick(id),
          role: "button",
          tabIndex: 0,
          "aria-label": REGIONS.find((r) => r.id === id)?.label ?? id,
          "aria-pressed": on.has(id),
          onKeyDown: (e: React.KeyboardEvent) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onRegionClick(id)),
        }
      : {};
  const R = (id: string) => ({ id: `${uid}-${id}`, "data-region": id, className: cls(id), ...handlers(id) });
  const Rl = (id: string) => ({ id: `${uid}-${id}`, "data-region": id, className: cls(id, "limb"), ...handlers(id) });

  const mirror = (x: number) => 2 * C - x;
  const limb = (a: number[], b: number[], w: number, id: string | null, right: boolean, cap: "round" | "butt" = "butt") => {
    const x1 = right ? mirror(a[0]) : a[0];
    const x2 = right ? mirror(b[0]) : b[0];
    return id ? (
      <line key={id} x1={x1} y1={a[1]} x2={x2} y2={b[1]} strokeWidth={w} strokeLinecap={cap} {...Rl(id)} />
    ) : (
      <line x1={x1} y1={a[1]} x2={x2} y2={b[1]} strokeWidth={w} strokeLinecap={cap} className="limb base" />
    );
  };
  const sides = [false, true] as const;
  const lr = (right: boolean) => (right ? "r" : "l");

  return (
    <svg viewBox="0 0 240 540" className={className} role="img" aria-label={title ?? `Ilustração ${gender === "FEMALE" ? "feminina" : "masculina"}, ${front ? "de frente" : "de costas"}`}>
      <style>{`
        .rg, .base { fill: var(--skin, #efe4f0); transition: fill .5s ease, stroke .5s ease, opacity .5s ease; }
        .limb { fill: none; stroke: var(--skin, #efe4f0); }
        .ghost { fill: transparent; }
        .cloth { fill: var(--cloth, #dcc5e0); }
        .hair { fill: var(--hair, #b996bf); }
        .contour { fill: none; stroke: #d6c2d9; stroke-width: 1.2; }
        .rg.on { fill: var(--accent); animation: area-pulse 1.6s ease-in-out infinite; }
        .limb.on { stroke: var(--accent); fill: none; }
        .cursor-pointer:hover { opacity: .8; }
      `}</style>
      <defs>
        <clipPath id={`${uid}-torso`}>
          <path d={torsoPath(d.sh, d.waist, d.hip)} />
        </clipPath>
      </defs>

      <g className="figure">
        {/* cabelo atrás */}
        {gender === "FEMALE" &&
          (front ? (
            <path className="hair" d="M86 60 Q84 14 120 14 Q156 14 154 60 L158 122 Q146 126 140 116 L140 70 L100 70 L100 116 Q94 126 82 122 Z" />
          ) : (
            <path className="hair" d="M86 60 Q84 14 120 14 Q156 14 154 60 L158 124 Q120 136 82 124 Z" />
          ))}

        {/* pernas */}
        {sides.map((right) => (
          <g key={`leg-${right}`}>
            {limb(leg.t, leg.k, d.thigh, `${p}-thigh-${lr(right)}`, right)}
            {limb(leg.k, leg.k2, d.knee, `${p}-knee-${lr(right)}`, right)}
            {limb(leg.k2, leg.a, d.shin, front ? `f-shin-${lr(right)}` : `b-calf-${lr(right)}`, right, "round")}
            {front ? (
              <ellipse cx={right ? mirror(tx - 9) : tx - 9} cy={518} rx={15} ry={8} {...R(`f-foot-${lr(right)}`)} />
            ) : (
              <ellipse cx={right ? mirror(tx - 4) : tx - 4} cy={516} rx={11} ry={8} className="base" />
            )}
          </g>
        ))}

        {/* braços */}
        {sides.map((right) => (
          <g key={`arm-${right}`}>
            {limb(arm.s, arm.e, d.arm[0], `${p}-upperarm-${lr(right)}`, right, "round")}
            {limb(arm.e, arm.w, d.arm[1], `${p}-forearm-${lr(right)}`, right)}
            {limb(arm.w, arm.h, d.arm[2], front ? `f-hand-${lr(right)}` : null, right, "round")}
          </g>
        ))}

        {/* pescoço */}
        <rect x={C - 10} y={80} width={20} height={30} rx={6} {...(front ? { className: "base" } : R("b-nape"))} />

        {/* tronco: regiões recortadas pelo contorno */}
        <g clipPath={`url(#${uid}-torso)`}>
          {front ? (
            <>
              <rect x={0} y={90} width={240} height={100} {...R("f-chest")} />
              <rect x={0} y={190} width={240} height={74} {...R("f-abdomen")} />
              <rect x={0} y={264} width={240} height={60} className="cloth" />
            </>
          ) : (
            <>
              <rect x={0} y={90} width={240} height={128} {...R("b-back")} />
              <rect x={0} y={218} width={240} height={46} {...R("b-lower-back")} />
              <rect x={0} y={264} width={240} height={60} {...R("b-glutes")} />
              <path d={`M ${C - 34} 272 Q ${C} 266 ${C + 34} 272 L ${C + 30} 300 Q ${C} 296 ${C - 30} 300 Z`} className="cloth" opacity={0.85} />
            </>
          )}
        </g>
        <path d={torsoPath(d.sh, d.waist, d.hip)} className="contour" />

        {front && (
          <>
            {/* virilhas e região íntima sobre a roupa íntima estilizada */}
            <path d={`M ${C - d.hip + 4} 266 L ${C - d.hip + 15} 264 L ${C - 10} 304 L ${C - 16} 306 Z`} {...R("f-bikini-l")} />
            <path d={`M ${C + d.hip - 4} 266 L ${C + d.hip - 15} 264 L ${C + 10} 304 L ${C + 16} 306 Z`} {...R("f-bikini-r")} />
            <path d={`M ${C - 22} 266 Q ${C} 262 ${C + 22} 266 L ${C + 14} 286 Q ${C} 290 ${C - 14} 286 Z`} {...R("f-groin")} className={`${cls("f-groin")} ${on.has("f-groin") ? "" : "ghost"}`} />
            <path d={`M ${C - 13} 288 Q ${C} 292 ${C + 13} 288 L ${C + 8} 304 Q ${C} 310 ${C - 8} 304 Z`} {...R("f-intimate")} className={`${cls("f-intimate")} ${on.has("f-intimate") ? "" : "ghost"}`} />

            <rect x={C - 3} y={196} width={6} height={62} rx={3} {...R("f-linha-alba")} className={`${cls("f-linha-alba")} ${on.has("f-linha-alba") ? "" : "ghost"}`} />

            {gender === "FEMALE" && (
              <>
                {sides.map((right) => (
                  <ellipse key={`br-${right}`} cx={right ? C + 19 : C - 19} cy={160} rx={17} ry={15} {...R(`f-breast-${lr(right)}`)} stroke="#e2d2e4" strokeWidth={1} />
                ))}
                {sides.map((right) => (
                  <circle key={`ar-${right}`} cx={right ? C + 19 : C - 19} cy={163} r={4.5} {...R(`f-areola-${lr(right)}`)} className={`${cls(`f-areola-${lr(right)}`)} ${on.has(`f-areola-${lr(right)}`) ? "" : "ghost"}`} />
                ))}
                <rect x={C - 4} y={146} width={8} height={30} rx={4} {...R("f-intermamas")} className={`${cls("f-intermamas")} ${on.has("f-intermamas") ? "" : "ghost"}`} />
              </>
            )}

            {sides.map((right) => (
              <ellipse key={`ax-${right}`} cx={right ? mirror(C - d.sh + 9) : C - d.sh + 9} cy={136} rx={5.5} ry={10} {...R(`f-armpit-${lr(right)}`)} className={`${cls(`f-armpit-${lr(right)}`)} ${on.has(`f-armpit-${lr(right)}`) ? "" : "ghost"}`} />
            ))}
          </>
        )}

        {/* cabeça */}
        {front ? (
          <>
            <ellipse cx={C} cy={54} rx={27} ry={33} {...R("f-face")} />
            {gender === "FEMALE" ? (
              <path className="hair" d="M93 50 Q98 20 120 20 Q144 20 148 52 Q136 32 118 32 Q102 34 93 50 Z" />
            ) : (
              <path className="hair" d="M92 46 Q92 18 120 18 Q148 18 148 46 Q140 30 120 30 Q100 30 92 46 Z" />
            )}
          </>
        ) : (
          <>
            <ellipse cx={C} cy={54} rx={27} ry={33} className="base" />
            {gender === "FEMALE" ? (
              <path className="hair" d="M92 54 Q90 18 120 18 Q150 18 148 54 L150 104 Q120 112 90 104 Z" />
            ) : (
              <path className="hair" d="M93 58 Q90 18 120 18 Q150 18 147 58 Q136 70 120 70 Q104 70 93 58 Z" />
            )}
          </>
        )}
      </g>
    </svg>
  );
}
