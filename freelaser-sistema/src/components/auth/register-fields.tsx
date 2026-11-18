"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatCpf, formatPhone, isValidCpf } from "@/lib/cpf";

/** Campos do cadastro com máscara e validação do CPF no navegador (o servidor valida de novo). */
export function RegisterFields({ fields = {}, values = {}, compact = false }: { fields?: Record<string, string>; values?: Record<string, string>; compact?: boolean }) {
  const [cpf, setCpf] = useState(formatCpf(values.cpf ?? ""));
  const [phone, setPhone] = useState(formatPhone(values.phone ?? ""));
  useEffect(() => {
    if (values.cpf !== undefined) setCpf(formatCpf(values.cpf));
    if (values.phone !== undefined) setPhone(formatPhone(values.phone));
  }, [values.cpf, values.phone]);
  const cpfError = cpf.replace(/\D/g, "").length === 11 && !isValidCpf(cpf) ? "CPF inválido" : fields.cpf;
  const err = (k: string, local?: string) => {
    const m = local ?? fields[k];
    return m ? (
      <p id={`${k}-err`} className="mt-1 text-xs font-semibold text-red-700">
        {m}
      </p>
    ) : null;
  };
  const gap = compact ? "gap-3" : "gap-4";
  return (
    <div className={`grid ${gap} sm:grid-cols-2`}>
      <div className="sm:col-span-2">
        <label htmlFor="r-name" className="label">Nome completo</label>
        <input id="r-name" name="name" defaultValue={values.name} required minLength={3} autoComplete="name" className="input" aria-invalid={!!fields.name} aria-describedby="name-err" />
        {err("name")}
      </div>
      <div className="sm:col-span-2">
        <label htmlFor="r-email" className="label">E-mail</label>
        <input id="r-email" name="email" type="email" defaultValue={values.email} required autoComplete="email" className="input" aria-invalid={!!fields.email} aria-describedby="email-err" />
        {err("email")}
      </div>
      <div>
        <label htmlFor="r-cpf" className="label">CPF</label>
        <input id="r-cpf" name="cpf" required inputMode="numeric" className="input" value={cpf} onChange={(e) => setCpf(formatCpf(e.target.value))} placeholder="000.000.000-00" aria-invalid={!!cpfError} aria-describedby="cpf-err" />
        {err("cpf", cpfError)}
      </div>
      <div>
        <label htmlFor="r-phone" className="label">Celular</label>
        <input id="r-phone" name="phone" required inputMode="tel" autoComplete="tel" className="input" value={phone} onChange={(e) => setPhone(formatPhone(e.target.value))} placeholder="(71) 90000-0000" aria-invalid={!!fields.phone} aria-describedby="phone-err" />
        {err("phone")}
      </div>
      <fieldset className="sm:col-span-2" aria-describedby="gender-err">
        <legend className="label">Você é</legend>
        <div className="flex gap-3">
          {[
            ["FEMALE", "Mulher"],
            ["MALE", "Homem"],
          ].map(([v, l]) => (
            <label key={v} className="flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-line px-4 py-3 font-bold has-[:checked]:border-brand has-[:checked]:bg-brand-soft has-[:checked]:text-brand">
              <input type="radio" name="gender" value={v} required defaultChecked={values.gender === v} className="accent-[var(--brand)]" />
              {l}
            </label>
          ))}
        </div>
        <p className="mt-1 text-xs text-muted">Usamos para mostrar as áreas e o serviço certos no agendamento. Dá para mudar depois em Dados pessoais.</p>
        {err("gender")}
      </fieldset>
      <div className="sm:col-span-2">
        <label htmlFor="r-pass" className="label">Senha</label>
        <input id="r-pass" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" aria-invalid={!!fields.password} aria-describedby="password-err pw-hint" />
        <p id="pw-hint" className="mt-1 text-xs text-muted">Mínimo de 8 caracteres, com letras e números.</p>
        {err("password")}
      </div>
      {!compact && (
        <div className="sm:col-span-2">
          <label htmlFor="r-ref" className="label">Código de indicação (opcional)</label>
          <input id="r-ref" name="referral" defaultValue={values.referral} maxLength={20} autoCapitalize="characters" className="input uppercase" placeholder="FREE12345" />
        </div>
      )}
      {/* honeypot anti-bot: invisível para pessoas */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 overflow-hidden">
        <label htmlFor="r-website">Não preencha</label>
        <input id="r-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <div className="space-y-2 text-sm sm:col-span-2">
        <label className="flex items-start gap-2">
          <input type="checkbox" name="acceptTerms" required className="mt-1 size-4 accent-[var(--brand)]" />
          <span>
            Li e aceito os{" "}
            <Link href="/legal/termos" target="_blank" className="font-bold text-brand underline">termos de uso</Link> e a{" "}
            <Link href="/legal/privacidade" target="_blank" className="font-bold text-brand underline">política de privacidade</Link> (LGPD).
          </span>
        </label>
        {err("acceptTerms")}
        <label className="flex items-start gap-2">
          <input type="checkbox" name="marketingOptIn" className="mt-1 size-4 accent-[var(--brand)]" />
          <span>Quero receber promoções e novidades por e-mail e WhatsApp (opcional).</span>
        </label>
      </div>
    </div>
  );
}
