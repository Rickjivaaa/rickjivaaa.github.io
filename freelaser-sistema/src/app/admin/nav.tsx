"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, CalendarDays, Dices, Gauge, History, LayoutTemplate, Map, MapPin, Megaphone, Menu, Palette, Settings, ShieldCheck, ShoppingBag, Users, X } from "lucide-react";

export const ADMIN_LINKS = [
  { href: "/admin", label: "Visão geral", Icon: Gauge },
  { href: "/admin/aparencia", label: "Aparência do site", Icon: Palette },
  { href: "/admin/paginas", label: "Páginas e textos", Icon: LayoutTemplate },
  { href: "/admin/areas", label: "Mapa do corpo / Áreas", Icon: Map },
  { href: "/admin/unidades", label: "Unidades", Icon: MapPin },
  { href: "/admin/loja", label: "Loja", Icon: ShoppingBag },
  { href: "/admin/agendamentos", label: "Agendamentos", Icon: CalendarDays },
  { href: "/admin/clientes", label: "Clientes", Icon: Users },
  { href: "/admin/blog", label: "Blog / Feed", Icon: BookOpen },
  { href: "/admin/jogo", label: "Mini game e cupons", Icon: Dices },
  { href: "/admin/popup", label: "Pop-up", Icon: Megaphone },
  { href: "/admin/configuracoes", label: "Configurações gerais", Icon: Settings },
  { href: "/admin/historico", label: "Histórico", Icon: History },
  { href: "/admin/seguranca", label: "Segurança (2FA)", Icon: ShieldCheck },
];

export function AdminNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const links = (
    <nav aria-label="Painel" className="grid gap-1">
      {ADMIN_LINKS.map(({ href, label, Icon }) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} onClick={() => setOpen(false)} aria-current={on ? "page" : undefined} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${on ? "bg-white text-brand shadow" : "text-white/85 hover:bg-white/10"}`}>
            <Icon className="size-4" aria-hidden="true" /> {label}
          </Link>
        );
      })}
    </nav>
  );
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="fixed top-3 left-3 z-40 grid size-11 place-items-center rounded-full bg-brand text-white shadow-lg lg:hidden" aria-label="Abrir menu do painel">
        <Menu />
      </button>
      <aside className="sticky top-0 hidden h-dvh overflow-y-auto bg-brand p-4 lg:block">{links}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="relative h-full w-72 overflow-y-auto bg-brand p-4">
            <button type="button" onClick={() => setOpen(false)} aria-label="Fechar menu" className="mb-4 text-white"><X /></button>
            {links}
          </aside>
        </div>
      )}
    </>
  );
}
