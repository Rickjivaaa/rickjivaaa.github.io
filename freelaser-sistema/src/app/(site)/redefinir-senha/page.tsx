import type { Metadata } from "next";
import { getTexts } from "@/lib/settings";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Nova senha", robots: { index: false } };

export default async function RedefinirPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  const t = await getTexts();
  return (
    <AuthShell title={t("redefinir_title")}>
      <ResetForm token={token} />
    </AuthShell>
  );
}
