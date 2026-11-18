"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { forgotPasswordAction, loginAction, registerAction, resetPasswordAction } from "@/app/actions/auth";
import { RegisterFields } from "./register-fields";

export function FormError({ msg }: { msg?: string }) {
  return msg ? (
    <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">
      {msg}
    </p>
  ) : null;
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  // controlado: a senha continua preenchida quando o 2FA pede o código
  const [pw, setPw] = useState("");
  return (
    <form action={action} className="grid gap-4">
      <FormError msg={state?.error} />
      <input type="hidden" name="next" value={next} />
      <div>
        <label htmlFor="l-email" className="label">E-mail</label>
        <input id="l-email" name="email" type="email" defaultValue={state?.values?.email} required autoComplete="email" className="input" />
      </div>
      <div>
        <label htmlFor="l-pass" className="label">Senha</label>
        <input id="l-pass" name="password" type="password" required autoComplete="current-password" className="input" value={pw} onChange={(e) => setPw(e.target.value)} />
      </div>
      {state?.fields?.code && (
        <div>
          <label htmlFor="l-code" className="label">Código de verificação (2FA)</label>
          <input id="l-code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus className="input tracking-[.4em]" />
        </div>
      )}
      <Link href="/recuperar-senha" className="justify-self-end text-sm font-semibold text-brand">
        Esqueci minha senha
      </Link>
      <button className="btn btn-brand text-lg" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
      <p className="text-center text-sm">
        Ainda não tem conta?{" "}
        <Link href={`/cadastro?next=${encodeURIComponent(next)}`} className="font-bold text-brand">
          Criar conta grátis
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next, referral }: { next: string; referral?: string }) {
  const [state, action, pending] = useActionState(registerAction, undefined);
  return (
    <form action={action} className="relative grid gap-5">
      <FormError msg={state?.error} />
      <input type="hidden" name="next" value={next} />
      <RegisterFields fields={state?.fields} values={{ ...(referral ? { referral } : {}), ...state?.values }} />
      <button className="btn btn-accent text-lg" disabled={pending}>
        {pending ? "Criando conta…" : "Criar minha conta"}
      </button>
      <p className="text-center text-sm">
        Já tem conta?{" "}
        <Link href={`/entrar?next=${encodeURIComponent(next)}`} className="font-bold text-brand">
          Entrar
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, undefined);
  if (state?.ok) return <p className="rounded-xl bg-brand-soft p-4 font-semibold">{state.message}</p>;
  return (
    <form action={action} className="grid gap-4">
      <FormError msg={state?.error} />
      <div>
        <label htmlFor="f-email" className="label">E-mail da conta</label>
        <input id="f-email" name="email" type="email" required className="input" />
      </div>
      <button className="btn btn-brand" disabled={pending}>
        Enviar link
      </button>
    </form>
  );
}

export function ResetForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(resetPasswordAction, undefined);
  return (
    <form action={action} className="grid gap-4">
      <FormError msg={state?.error} />
      <input type="hidden" name="token" value={token} />
      <div>
        <label htmlFor="n-pass" className="label">Nova senha</label>
        <input id="n-pass" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
        <p className="mt-1 text-xs text-muted">Mínimo de 8 caracteres, com letras e números.</p>
      </div>
      <button className="btn btn-brand" disabled={pending}>
        Salvar nova senha
      </button>
    </form>
  );
}
