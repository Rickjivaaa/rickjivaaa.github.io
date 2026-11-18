import { Download } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { deleteAccountAction, updatePrivacyAction } from "@/app/actions/account";
import { ActionForm } from "@/components/forms";

export const metadata = { title: "Privacidade" };

export default async function PrivacidadePage() {
  const u = await requireUser("/conta/privacidade");
  return (
    <div className="grid gap-6">
      <div className="card p-6 sm:p-8">
        <h2 className="mb-5 text-3xl">Preferências de comunicação</h2>
        <ActionForm action={updatePrivacyAction}>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="marketingOptIn" defaultChecked={u.marketingOptIn} className="mt-1 size-4 accent-[var(--brand)]" />
            <span>Quero receber promoções e novidades por e-mail e WhatsApp. Avisos sobre pedidos e agendamentos continuam chegando normalmente.</span>
          </label>
        </ActionForm>
      </div>

      <div className="card p-6 sm:p-8">
        <h2 className="mb-2 text-3xl">Exportar meus dados</h2>
        <p className="mb-4 text-sm text-muted">Baixe um arquivo com seus dados de cadastro, endereços, agendamentos, pedidos e cupons.</p>
        <a href="/api/conta/exportar" className="btn btn-ghost text-brand">
          <Download className="size-4" /> Baixar meus dados (JSON)
        </a>
      </div>

      <div className="card border-2 border-red-200 p-6 sm:p-8">
        <h2 className="mb-2 text-3xl text-red-700">Excluir conta</h2>
        <p className="mb-4 text-sm text-muted">
          Seus dados pessoais são apagados. Pedidos já feitos ficam anonimizados por exigência fiscal. Esta ação não pode ser desfeita.
        </p>
        <ActionForm action={deleteAccountAction} submit="Excluir minha conta" submitClass="btn bg-red-700 text-white justify-self-start">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="d-confirm">Digite EXCLUIR</label>
              <input id="d-confirm" name="confirm" required className="input" autoComplete="off" />
            </div>
            <div>
              <label className="label" htmlFor="d-pass">Sua senha</label>
              <input id="d-pass" name="password" type="password" required className="input" autoComplete="current-password" />
            </div>
          </div>
        </ActionForm>
      </div>
    </div>
  );
}
