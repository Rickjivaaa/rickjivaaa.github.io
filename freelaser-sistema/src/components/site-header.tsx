"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Lock, Menu, ShoppingBag, User, X } from "lucide-react";

// Os nomes dos itens vêm do painel (Páginas e textos › Outras páginas › Menu do cabeçalho).
const NAV_ITEMS = [
  { href: "/servicos", key: "nav_servicos", label: "Serviços" },
  { href: "/servicos#mapa-do-corpo", key: "nav_mapa", label: "Mapa do corpo" },
  { href: "/unidades", key: "nav_unidades", label: "Unidades" },
  { href: "/loja", key: "nav_loja", label: "Loja", locked: true },
  { href: "/blog", key: "nav_blog", label: "Blog" },
  { href: "/contato", key: "nav_contato", label: "Fale conosco" },
];

export function SiteHeader({ logo, user, cartCount, labels = {} }: { logo: string; user: { name: string; role: string } | null; cartCount: number; labels?: Record<string, string> }) {
  const NAV = NAV_ITEMS.map((n) => ({ ...n, label: labels[n.key] || n.label }));
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    let last = window.scrollY;
    // some ao descer (depois de meia tela) e volta ao subir: não cobre títulos nem o túnel
    const on = () => {
      const y = window.scrollY;
      setScrolled(y > 24);
      if (Math.abs(y - last) > 4) { setHidden(y > last && y > window.innerHeight * 0.5); last = y; }
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
  }, [open]);

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${hidden && !open ? "-translate-y-full" : ""} ${scrolled || open ? "bg-white/80 shadow-[0_1px_0_rgba(0,0,0,.06)] backdrop-blur-xl" : ""}`}>
      <a href="#conteudo" className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-lg focus:bg-white focus:p-3">
        Pular para o conteúdo
      </a>
      <div className={`mx-auto flex max-w-7xl items-center gap-4 px-4 transition-all duration-500 sm:px-6 ${scrolled ? "h-16" : "h-20"}`}>
        <Link href="/" className="relative z-10 shrink-0" aria-label="Freelaser Clinic — página inicial">
          <Image src={logo} alt="Freelaser Clinic" width={150} height={42} priority className="h-8 w-auto sm:h-9" />
        </Link>

        <nav aria-label="Principal" className="ml-6 hidden flex-1 items-center gap-1 lg:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`group relative flex items-center gap-1 rounded-full px-3 py-2 text-sm font-semibold transition-colors hover:text-brand ${pathname === n.href ? "text-brand" : ""}`}
            >
              {n.label}
              {n.locked && !user && <Lock className="size-3 opacity-60" aria-label="exige login" />}
              <span className="absolute inset-x-3 bottom-1 h-0.5 origin-left scale-x-0 rounded bg-accent transition-transform duration-300 group-hover:scale-x-100" />
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {user && (
            <Link href="/carrinho" className="relative grid size-10 place-items-center rounded-full hover:bg-brand-soft" aria-label={`Carrinho (${cartCount} itens)`}>
              <ShoppingBag className="size-5" />
              {cartCount > 0 && <span className="absolute -top-0.5 -right-0.5 grid size-5 place-items-center rounded-full bg-accent text-[11px] font-bold">{cartCount}</span>}
            </Link>
          )}
          <Link
            href={user ? (user.role === "ADMIN" ? "/admin" : "/conta") : "/entrar"}
            className="hidden items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold hover:bg-brand-soft sm:flex"
          >
            <User className="size-4" />
            {user ? user.name.split(" ")[0] : "Entrar"}
          </Link>
          <Link href="/avaliacao" className="btn btn-accent hidden !px-5 !py-2.5 text-sm md:inline-flex">
            Agendar avaliação grátis
          </Link>
          <button
            type="button"
            className="grid size-10 place-items-center rounded-full hover:bg-brand-soft lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Fechar menu" : "Abrir menu"}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>

      <div
        id="menu-mobile"
        className={`fixed inset-x-0 top-0 -z-10 h-dvh bg-white px-6 pt-24 pb-10 transition-all duration-500 lg:hidden ${open ? "visible opacity-100" : "invisible -translate-y-4 opacity-0"}`}
      >
        <nav aria-label="Menu mobile" className="flex flex-col gap-1">
          {NAV.map((n, i) => (
            <Link
              key={n.href}
              href={n.href}
              className="font-heading flex items-center gap-2 border-b border-line py-4 text-4xl text-ink transition-all duration-500"
              style={{ transitionDelay: open ? `${i * 50}ms` : "0ms", transform: open ? "none" : "translateY(12px)", opacity: open ? 1 : 0 }}
            >
              {n.label}
              {n.locked && !user && <Lock className="size-5 opacity-50" />}
            </Link>
          ))}
          <Link href={user ? "/conta" : "/entrar"} className="font-heading border-b border-line py-4 text-4xl text-brand">
            {user ? "Minha conta" : "Entrar / Criar conta"}
          </Link>
        </nav>
        <Link href="/avaliacao" className="btn btn-accent mt-8 w-full text-lg">
          Agendar avaliação grátis
        </Link>
      </div>
    </header>
  );
}
