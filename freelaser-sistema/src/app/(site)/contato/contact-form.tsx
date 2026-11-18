"use client";

import { useState } from "react";
import { formatPhone } from "@/lib/cpf";
import { waLink } from "@/lib/format";
import { WhatsAppIcon } from "@/components/social-icons";

export function ContactForm({ whatsapp, units }: { whatsapp: string; units: string[] }) {
  const [f, setF] = useState({ name: "", phone: "", unit: units[0] ?? "", subject: "" });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: k === "phone" ? formatPhone(e.target.value) : e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const msg = `Olá! Meu nome é ${f.name.trim()}.\nTelefone: ${f.phone}\nUnidade: ${f.unit}\nAssunto: ${f.subject.trim()}`;
    window.open(waLink(whatsapp, msg), "_blank", "noopener,noreferrer");
  }

  return (
    <form onSubmit={submit} className="card grid gap-4 p-6 sm:p-8">
      <div>
        <label htmlFor="c-name" className="label">Nome</label>
        <input id="c-name" required minLength={2} maxLength={80} className="input" value={f.name} onChange={set("name")} autoComplete="name" />
      </div>
      <div>
        <label htmlFor="c-phone" className="label">Telefone</label>
        <input id="c-phone" required inputMode="tel" className="input" value={f.phone} onChange={set("phone")} autoComplete="tel" placeholder="(71) 90000-0000" />
      </div>
      <div>
        <label htmlFor="c-unit" className="label">Unidade</label>
        <select id="c-unit" className="input" value={f.unit} onChange={set("unit")}>
          {units.map((u) => (
            <option key={u}>{u}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="c-subject" className="label">Assunto</label>
        <textarea id="c-subject" required maxLength={500} rows={4} className="input" value={f.subject} onChange={set("subject")} />
      </div>
      <button className="btn mt-2 bg-[#25D366] text-lg text-white">
        <WhatsAppIcon className="size-5" /> Enviar pelo WhatsApp
      </button>
      <p className="text-xs text-muted">Ao enviar, o WhatsApp abre com a sua mensagem já escrita. Nada fica salvo no site.</p>
    </form>
  );
}
