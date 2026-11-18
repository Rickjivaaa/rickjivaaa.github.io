import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Check, Lock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

const safe = (n?: string) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/conta");

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safe((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  const shop = /^\/(loja|carrinho|checkout)/.test(next);
  return (
    <AuthShell
      title={shop ? "A loja é exclusiva" : "Entrar"}
      sub={shop ? "Entre ou crie sua conta grátis para ver os produtos, pacotes e preços." : "Que bom te ver de novo!"}
      aside={
        <div>
          {shop && <Lock className="mb-4 size-10 text-accent" />}
          <p className="font-heading text-5xl">{shop ? "Vantagens de ter conta" : "Escolha ser Free."}</p>
          <ul className="mt-6 space-y-3 text-white/90">
            {["Compre pacotes e agende com seus créditos", "Acompanhe pedidos e agendamentos", "Guarde seus cupons e prêmios", "Ofertas exclusivas para clientes"].map((t) => (
              <li key={t} className="flex gap-2">
                <Check className="size-5 shrink-0 text-accent" /> {t}
              </li>
            ))}
          </ul>
        </div>
      }
    >
      <LoginForm next={next} />
    </AuthShell>
  );
}
