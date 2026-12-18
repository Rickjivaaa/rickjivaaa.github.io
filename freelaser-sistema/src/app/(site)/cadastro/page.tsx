import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getTexts } from "@/lib/settings";
import { AuthShell } from "@/components/auth/auth-shell";
import { RegisterForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Criar conta", robots: { index: false } };

const safe = (n?: string) => (n && n.startsWith("/") && !n.startsWith("//") ? n : "/conta");

export default async function CadastroPage({ searchParams }: { searchParams: Promise<{ next?: string; indicacao?: string }> }) {
  const sp = await searchParams;
  const next = safe(sp.next);
  if (await getCurrentUser()) redirect(next);
  const t = await getTexts();
  return (
    <AuthShell title={t("cadastro_title")} sub={t("cadastro_sub")}>
      <RegisterForm next={next} referral={sp.indicacao?.slice(0, 20)} />
    </AuthShell>
  );
}
