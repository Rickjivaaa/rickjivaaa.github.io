"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Gift, Home, KeyRound, MapPin, Package, Shield, Ticket, User } from "lucide-react";

export const ACCOUNT_LINKS = [
  { href: "/conta", label: "Início", Icon: Home },
  { href: "/conta/agendamentos", label: "Agendamentos", Icon: CalendarDays },
  { href: "/conta/pedidos", label: "Pedidos", Icon: Package },
  { href: "/conta/pacotes", label: "Pacotes e créditos", Icon: Gift },
  { href: "/conta/cupons", label: "Cupons e prêmios", Icon: Ticket },
  { href: "/conta/dados", label: "Dados pessoais", Icon: User },
  { href: "/conta/enderecos", label: "Endereços", Icon: MapPin },
  { href: "/conta/seguranca", label: "Senha", Icon: KeyRound },
  { href: "/conta/privacidade", label: "Privacidade (LGPD)", Icon: Shield },
];

export function AccountNav() {
  const path = usePathname();
  return (
    <nav aria-label="Área do cliente" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0">
      {ACCOUNT_LINKS.map(({ href, label, Icon }) => {
        const on = path === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={on ? "page" : undefined}
            className={`flex shrink-0 items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-all lg:rounded-2xl ${on ? "bg-brand text-white shadow-lg" : "bg-white hover:bg-brand-soft hover:text-brand"}`}
          >
            <Icon className="size-4" aria-hidden="true" /> {label}
          </Link>
        );
      })}
    </nav>
  );
}
