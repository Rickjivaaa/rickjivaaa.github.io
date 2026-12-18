import type { Metadata } from "next";
import { getTexts } from "@/lib/settings";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Recuperar senha", robots: { index: false } };

export default async function RecuperarPage() {
  const t = await getTexts();
  return (
    <AuthShell title={t("recuperar_title")} sub={t("recuperar_sub")}>
      <ForgotForm />
    </AuthShell>
  );
}
