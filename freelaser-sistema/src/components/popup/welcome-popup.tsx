"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useCallback, useEffect, useRef, useState, useTransition } from "react";
import { Gift, Loader2, Volume2, VolumeX, X } from "lucide-react";
import { loginCore, registerCore } from "@/app/actions/auth";
import { gameStatusAction, markPopupSeenAction, playAction, setCpfAction, type GameStatus } from "@/app/actions/game";
import type { PlayResult } from "@/lib/game";
import type { FormState } from "@/lib/validation";
import { formatCpf } from "@/lib/cpf";
import { fmtDate } from "@/lib/format";
import { RegisterFields } from "@/components/auth/register-fields";
import { FormError } from "@/components/auth/forms";
import { CopyButton } from "@/components/forms";
import { chime, confetti, ScratchCard } from "./scratch-card";

const KEY = "fl_popup_seen";

type Step = "intro" | "register" | "login" | "cpf" | "game" | "result" | "already" | "disabled";

function alreadySeen(): boolean {
  try {
    if (localStorage.getItem(KEY)) return true;
  } catch {
    /* modo privado */
  }
  return document.cookie.includes(`${KEY}=1`);
}

function rememberSeen() {
  try {
    localStorage.setItem(KEY, String(Date.now()));
  } catch {
    /* modo privado */
  }
  document.cookie = `${KEY}=1; max-age=${60 * 60 * 24 * 365 * 2}; path=/; samesite=lax`;
}

export function WelcomePopup({ delaySeconds, title, text, image, gameEnabled, regulation, loggedIn, seenOnServer }: { delaySeconds: number; title: string; text: string; image?: string; gameEnabled: boolean; regulation: string; loggedIn: boolean; seenOnServer: boolean }) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [step, setStep] = useState<Step>("intro");
  const [result, setResult] = useState<PlayResult | null>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);

  // só na primeira visita deste navegador, depois de N segundos
  useEffect(() => {
    if (seenOnServer || alreadySeen()) return;
    const t = setTimeout(() => {
      lastFocus.current = document.activeElement as HTMLElement;
      setOpen(true);
    }, Math.max(0, delaySeconds) * 1000);
    return () => clearTimeout(t);
  }, [delaySeconds, seenOnServer]);

  const close = useCallback(() => {
    rememberSeen();
    markPopupSeenAction().catch(() => {});
    setClosing(true);
    setTimeout(() => {
      setOpen(false);
      setClosing(false);
      lastFocus.current?.focus?.();
    }, 300);
  }, []);

  // Esc fecha; Tab fica preso dentro do modal
  useEffect(() => {
    if (!open) return;
    const el = dialog.current!;
    const focusables = () => Array.from(el.querySelectorAll<HTMLElement>('button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])')).filter((x) => !x.hasAttribute("disabled") && x.offsetParent !== null);
    setTimeout(() => focusables()[0]?.focus(), 50);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return close();
      if (e.key !== "Tab") return;
      const f = focusables();
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) (e.preventDefault(), f[f.length - 1].focus());
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) (e.preventDefault(), f[0].focus());
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, step, close]);

  if (!open) return null;

  return (
    <div className={`fixed inset-0 z-[60] grid place-items-end p-0 sm:place-items-center sm:p-4 ${closing ? "animate-[fadeOut_.3s_ease_forwards]" : "animate-[fadeIn_.4s_ease]"}`}>
      <div className="absolute inset-0 bg-ink/50 backdrop-blur-sm" onClick={close} aria-hidden="true" />
      <div
        ref={dialog}
        role="dialog"
        aria-modal="true"
        aria-labelledby="popup-title"
        data-lenis-prevent
        className={`relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[2rem] bg-white p-6 shadow-2xl sm:rounded-[2rem] sm:p-8 ${closing ? "" : "animate-[popIn_.5s_cubic-bezier(.2,.9,.3,1.2)]"}`}
      >
        <button type="button" onClick={close} aria-label="Fechar" className="absolute top-4 right-4 grid size-10 place-items-center rounded-full bg-bg hover:bg-brand-soft">
          <X className="size-5" />
        </button>
        <div key={step} className="animate-[fadeUp_.4s_ease]">
          <PopupBody step={step} setStep={setStep} result={result} setResult={setResult} image={image} title={title} text={text} gameEnabled={gameEnabled} regulation={regulation} loggedIn={loggedIn} close={close} />
        </div>
      </div>
    </div>
  );
}

function PopupBody({ step, setStep, result, setResult, image, title, text, gameEnabled, regulation, loggedIn, close }: { step: Step; setStep: (s: Step) => void; result: PlayResult | null; setResult: (r: PlayResult) => void; image?: string; title: string; text: string; gameEnabled: boolean; regulation: string; loggedIn: boolean; close: () => void }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [checking, startCheck] = useTransition();

  const routeByStatus = (s: GameStatus) => setStep(s === "can_play" ? "game" : s === "needs_cpf" ? "cpf" : s === "already_played" ? "already" : s === "disabled" ? "disabled" : "register");
  const goPlay = () => startCheck(async () => routeByStatus(await gameStatusAction()));

  if (step === "intro")
    return (
      <div className="text-center">
        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={image} alt="" className="mx-auto max-h-32 w-auto animate-[wiggle_1.6s_ease-in-out_infinite]" />
        ) : (
          <span className="mx-auto grid size-20 place-items-center rounded-full bg-accent text-ink shadow-lg animate-[wiggle_1.6s_ease-in-out_infinite]">
            <Gift className="size-10" />
          </span>
        )}
        <h2 id="popup-title" className="mt-5 text-5xl text-brand">{title}</h2>
        <p className="mt-3 text-muted">{text}</p>
        {gameEnabled ? (
          <>
            <button type="button" onClick={loggedIn ? goPlay : () => setStep("register")} className="btn btn-accent mt-6 w-full text-lg" disabled={checking}>
              {checking && <Loader2 className="size-5 animate-spin" />} Quero jogar!
            </button>
            {!loggedIn && (
              <button type="button" onClick={() => setStep("login")} className="mt-3 text-sm font-bold text-brand">
                Já tenho conta
              </button>
            )}
          </>
        ) : (
          <Link href="/avaliacao" onClick={close} className="btn btn-accent mt-6 w-full text-lg">Agendar avaliação grátis</Link>
        )}
        <p className="mt-5 text-[11px] leading-snug text-muted">{regulation} <Link href="/legal/promocoes" className="underline" onClick={close}>Regulamento</Link></p>
      </div>
    );

  if (step === "register") return <RegisterStep onDone={() => (router.refresh(), goPlay())} onLogin={() => setStep("login")} />;
  if (step === "login") return <LoginStep onDone={() => (router.refresh(), goPlay())} onRegister={() => setStep("register")} />;
  if (step === "cpf") return <CpfStep onDone={routeByStatus} />;

  if (step === "game")
    return (
      <GameStep
        onResult={(r) => {
          setResult(r);
        }}
        result={result}
        error={error}
        onError={(already, msg) => (already ? setStep("already") : setError(msg))}
        onRevealed={() => setStep("result")}
      />
    );

  if (step === "result" && result)
    return (
      <div className="text-center">
        <h2 id="popup-title" className="text-5xl text-brand">{result.couponCode ? "Você ganhou!" : "Quase!"}</h2>
        <p className="font-heading mt-3 text-4xl">{result.prizeName}</p>
        <p className="mt-2 text-muted">{result.description}</p>
        {result.couponCode && (
          <div className="mt-6 rounded-3xl border-2 border-dashed border-accent bg-accent-soft p-5">
            <p className="text-xs font-bold text-muted uppercase">Seu cupom</p>
            <p className="font-heading mt-1 text-4xl tracking-wider text-brand">{result.couponCode}</p>
            {result.expiresAt && <p className="mt-1 text-xs text-muted">Válido até {fmtDate(result.expiresAt)} · enviado para o seu e-mail</p>}
            <div className="mt-3 flex justify-center gap-2">
              <CopyButton text={result.couponCode} />
              {(result.prizeType === "PERCENT" || result.prizeType === "FIXED") && (
                <Link href={`/carrinho?cupom=${result.couponCode}`} onClick={close} className="rounded-full bg-accent px-3 py-1.5 text-xs font-bold">Aplicar no carrinho</Link>
              )}
            </div>
          </div>
        )}
        <Link href="/conta/cupons" onClick={close} className="btn btn-brand mt-6 w-full">Ver meus cupons</Link>
      </div>
    );

  if (step === "already")
    return (
      <div className="text-center">
        <h2 id="popup-title" className="text-5xl text-brand">Você já participou!</h2>
        <p className="mt-3 text-muted">Cada CPF joga uma vez. Seus cupons estão na sua área do cliente.</p>
        <Link href="/conta/cupons" onClick={close} className="btn btn-brand mt-6 w-full">Ver meus cupons</Link>
      </div>
    );

  return (
    <div className="text-center">
      <h2 id="popup-title" className="text-4xl text-brand">O jogo está pausado</h2>
      <p className="mt-3 text-muted">Volte em breve para novas promoções!</p>
      <button type="button" onClick={close} className="btn btn-brand mt-6">Fechar</button>
    </div>
  );
}

function RegisterStep({ onDone, onLogin }: { onDone: () => void; onLogin: () => void }) {
  const [state, action, pending] = useActionState(async (_: FormState, fd: FormData) => {
    const r = await registerCore(fd);
    if (r?.ok) onDone();
    return r;
  }, undefined);
  return (
    <form action={action} className="relative grid gap-4">
      <h2 id="popup-title" className="pr-10 text-4xl text-brand">Crie sua conta e jogue</h2>
      <p className="-mt-2 text-sm text-muted">Leva 30 segundos. Uma jogada por CPF.</p>
      <FormError msg={state?.error} />
      <RegisterFields fields={state?.fields} values={state?.values} compact />
      <button className="btn btn-accent text-lg" disabled={pending}>
        {pending && <Loader2 className="size-5 animate-spin" />} Criar conta e jogar
      </button>
      <button type="button" onClick={onLogin} className="text-sm font-bold text-brand">Já tenho conta</button>
    </form>
  );
}

function LoginStep({ onDone, onRegister }: { onDone: () => void; onRegister: () => void }) {
  const [state, action, pending] = useActionState(async (_: FormState, fd: FormData) => {
    const r = await loginCore(fd);
    if (r?.ok) onDone();
    return r;
  }, undefined);
  return (
    <form action={action} className="grid gap-4">
      <h2 id="popup-title" className="pr-10 text-4xl text-brand">Entrar e jogar</h2>
      <FormError msg={state?.error} />
      <div>
        <label htmlFor="pl-email" className="label">E-mail</label>
        <input id="pl-email" name="email" type="email" required autoComplete="email" defaultValue={state?.values?.email} className="input" />
      </div>
      <div>
        <label htmlFor="pl-pass" className="label">Senha</label>
        <input id="pl-pass" name="password" type="password" required autoComplete="current-password" className="input" />
      </div>
      <button className="btn btn-brand text-lg" disabled={pending}>
        {pending && <Loader2 className="size-5 animate-spin" />} Entrar
      </button>
      <button type="button" onClick={onRegister} className="text-sm font-bold text-brand">Criar conta</button>
    </form>
  );
}

function CpfStep({ onDone }: { onDone: (s: GameStatus) => void }) {
  const [cpf, setCpf] = useState("");
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await setCpfAction(cpf);
          if (r.ok && r.status) onDone(r.status);
          else setErr(r.error ?? "Erro");
        });
      }}
      className="grid gap-4"
    >
      <h2 id="popup-title" className="pr-10 text-4xl text-brand">Falta seu CPF</h2>
      <p className="-mt-2 text-sm text-muted">Usamos o CPF (guardado criptografado) para garantir uma jogada por pessoa.</p>
      <FormError msg={err} />
      <div>
        <label htmlFor="pc-cpf" className="label">CPF</label>
        <input id="pc-cpf" required inputMode="numeric" value={cpf} onChange={(e) => setCpf(formatCpf(e.target.value))} className="input" placeholder="000.000.000-00" />
      </div>
      <button className="btn btn-accent" disabled={pending}>Continuar</button>
    </form>
  );
}

function GameStep({ result, onResult, onError, onRevealed, error }: { result: PlayResult | null; onResult: (r: PlayResult) => void; onError: (already: boolean, msg: string) => void; onRevealed: () => void; error: string }) {
  const [sound, setSound] = useState(true);
  const started = useRef(false);
  const start = () => {
    if (started.current) return;
    started.current = true;
    playAction().then((r) => (r.ok ? onResult(r.result) : onError(r.reason === "already", r.message)));
  };
  return (
    <div className="text-center">
      <div className="flex items-center justify-between">
        <h2 id="popup-title" className="text-4xl text-brand">Raspe e ganhe!</h2>
        <button type="button" onClick={() => setSound((s) => !s)} aria-label={sound ? "Desligar som" : "Ligar som"} aria-pressed={sound} className="mr-12 grid size-10 place-items-center rounded-full bg-bg">
          {sound ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
        </button>
      </div>
      <p className="mt-1 mb-5 text-sm text-muted">Arraste o dedo (ou o mouse) para raspar.</p>
      <FormError msg={error} />
      <ScratchCard
        ready={!!result}
        onStart={start}
        onDone={() => {
          if (result?.couponCode) {
            confetti();
            if (sound) chime();
          }
          setTimeout(onRevealed, 900);
        }}
      >
        {result ? (
          <div>
            <p className="font-heading text-4xl text-brand">{result.prizeName}</p>
            <p className="mt-1 text-sm text-muted">{result.couponCode ? "Prêmio garantido!" : "Fica pra próxima!"}</p>
          </div>
        ) : (
          <Loader2 className="size-8 animate-spin text-brand" aria-label="Sorteando" />
        )}
      </ScratchCard>
    </div>
  );
}
