import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forms";

export const metadata: Metadata = { title: "Recuperar senha", robots: { index: false } };

export default function RecuperarPage() {
  return (
    <AuthShell title="Recuperar senha" sub="Enviaremos um link para o seu e-mail.">
      <ForgotForm />
    </AuthShell>
  );
}
