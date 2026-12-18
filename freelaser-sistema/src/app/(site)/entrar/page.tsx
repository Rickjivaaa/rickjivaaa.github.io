import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Check, Lock } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getTexts } from "@/lib/settings";
import { AuthShell } from "@/components/auth/auth-shell";
import { LoginForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Entrar", robots: { index: false } };

const safe = (n?: string) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/conta");

export default async function EntrarPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safe((await searchParams).next);
  if (await getCurrentUser()) redirect(next);
  const shop = /^\/(loja|carrinho|checkout)/.test(next);
  const t = await getTexts();
  const benefits = t("entrar_benefits").split("\n").map((l) => l.trim()).filter(Boolean);
  return (
    <AuthShell
      title={shop ? t("entrar_shopTitle") : t("entrar_title")}
      sub={shop ? t("entrar_shopSub") : t("entrar_sub")}
      aside={
        <div>
          {shop && <Lock className="mb-4 size-10 text-accent" />}
          <p className="font-heading text-5xl">{shop ? t("entrar_shopAside") : t("auth_slogan")}</p>
          <ul className="mt-6 space-y-3 text-white/90">
            {benefits.map((b) => (
              <li key={b} className="flex gap-2">
                <Check className="size-5 shrink-0 text-accent" /> {b}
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
