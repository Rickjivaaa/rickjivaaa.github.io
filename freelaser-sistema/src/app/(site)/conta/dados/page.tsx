import { requireUser } from "@/lib/auth";
import { decryptCpf } from "@/lib/crypto";
import { maskCpf, formatPhone } from "@/lib/cpf";
import { updateProfileAction } from "@/app/actions/account";
import { ActionForm } from "@/components/forms";

export const metadata = { title: "Dados pessoais" };

export default async function DadosPage() {
  const u = await requireUser("/conta/dados");
  const cpf = u.cpfEnc ? decryptCpf(u.cpfEnc) : null;
  return (
    <div className="card p-6 sm:p-8">
      <ActionForm action={updateProfileAction}>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="p-name">Nome</label>
            <input id="p-name" name="name" defaultValue={u.name} required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="p-email">E-mail</label>
            <input id="p-email" value={u.email} disabled className="input opacity-70" />
          </div>
          <div>
            <label className="label" htmlFor="p-cpf">CPF</label>
            {cpf ? (
              <input id="p-cpf" value={maskCpf(cpf)} disabled className="input opacity-70" aria-describedby="cpf-help" />
            ) : (
              <input id="p-cpf" name="cpf" className="input" placeholder="000.000.000-00" inputMode="numeric" aria-describedby="cpf-help" />
            )}
            <p id="cpf-help" className="mt-1 text-xs text-muted">Por segurança, o CPF fica criptografado e só pode ser alterado pelo SAC.</p>
          </div>
          <div>
            <label className="label" htmlFor="p-phone">Celular</label>
            <input id="p-phone" name="phone" defaultValue={u.phone ? formatPhone(u.phone) : ""} required className="input" />
          </div>
          <div>
            <label className="label" htmlFor="p-birth">Data de nascimento</label>
            <input id="p-birth" name="birthDate" type="date" defaultValue={u.birthDate?.toISOString().slice(0, 10)} className="input" />
          </div>
          <div>
            <label className="label" htmlFor="p-gender">Gênero</label>
            <select id="p-gender" name="gender" defaultValue={u.gender ?? ""} className="input">
              <option value="">Prefiro não informar</option>
              <option value="FEMALE">Feminino</option>
              <option value="MALE">Masculino</option>
            </select>
          </div>
        </div>
      </ActionForm>
    </div>
  );
}
