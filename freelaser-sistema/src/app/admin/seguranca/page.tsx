import QRCode from "qrcode";
import { requireAdmin } from "@/lib/auth";
import { newTotpSecret, otpauthUrl } from "@/lib/totp";
import { disable2fa, enable2fa } from "../actions/security";
import { AdminForm, Field, PageTitle } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function SegurancaAdmin() {
  const admin = await requireAdmin();
  const enabled = !!admin.totpSecretEnc;
  const secret = newTotpSecret();
  const qr = enabled ? "" : await QRCode.toString(otpauthUrl(secret, admin.email), { type: "svg", margin: 1, width: 200 });
  return (
    <>
      <PageTitle title="Segurança da conta" help="Verificação em duas etapas (2FA): além da senha, o login pede um código do app autenticador do seu celular." />
      {enabled ? (
        <section className="card max-w-xl p-6">
          <p className="mb-4 font-bold text-green-700">✔ Verificação em duas etapas ATIVA.</p>
          <AdminForm action={disable2fa} submit="Desativar 2FA">
            <Field label="Sua senha (para confirmar)"><input name="password" type="password" required className="input" autoComplete="current-password" /></Field>
          </AdminForm>
        </section>
      ) : (
        <section className="card grid max-w-2xl gap-6 p-6 sm:grid-cols-[220px_1fr]">
          <div className="rounded-2xl bg-white p-2 ring-1 ring-line" dangerouslySetInnerHTML={{ __html: qr }} aria-label="QR Code para o app autenticador" />
          <div>
            <ol className="mb-4 list-decimal space-y-1 pl-5 text-sm">
              <li>Instale o Google Authenticator, Authy ou similar.</li>
              <li>Escaneie o QR Code (ou digite a chave abaixo).</li>
              <li>Digite o código de 6 dígitos que aparece no app.</li>
            </ol>
            <p className="mb-4 rounded-xl bg-bg p-3 font-mono text-xs break-all">{secret}</p>
            <AdminForm action={enable2fa} submit="Ativar 2FA">
              <input type="hidden" name="secret" value={secret} />
              <Field label="Código do app"><input name="code" inputMode="numeric" maxLength={6} required className="input tracking-[.4em]" autoComplete="one-time-code" /></Field>
            </AdminForm>
          </div>
        </section>
      )}
    </>
  );
}
