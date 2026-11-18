import { requireUser } from "@/lib/auth";
import { changePasswordAction } from "@/app/actions/account";
import { ActionForm } from "@/components/forms";

export const metadata = { title: "Senha" };

export default async function SegurancaPage() {
  await requireUser("/conta/seguranca");
  return (
    <div className="card max-w-xl p-6 sm:p-8">
      <h2 className="mb-5 text-3xl">Trocar senha</h2>
      <ActionForm action={changePasswordAction} submit="Trocar senha" resetOnSuccess>
        <div>
          <label className="label" htmlFor="s-cur">Senha atual</label>
          <input id="s-cur" name="current" type="password" required autoComplete="current-password" className="input" />
        </div>
        <div>
          <label className="label" htmlFor="s-new">Nova senha</label>
          <input id="s-new" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
          <p className="mt-1 text-xs text-muted">Mínimo de 8 caracteres, com letras e números.</p>
        </div>
      </ActionForm>
    </div>
  );
}
