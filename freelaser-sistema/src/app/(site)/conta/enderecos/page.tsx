import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { deleteAddressAction, saveAddressAction, setDefaultAddressAction } from "@/app/actions/account";
import { ActionForm, AddressFields, ConfirmButton } from "@/components/forms";

export const metadata = { title: "Endereços" };

export default async function EnderecosPage() {
  const u = await requireUser("/conta/enderecos");
  const list = await db.address.findMany({ where: { userId: u.id }, orderBy: { isDefault: "desc" } });
  return (
    <div className="grid gap-6">
      {list.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {list.map((a) => (
            <li key={a.id} className="card p-5 text-sm">
              <p className="font-bold">
                {a.label} {a.isDefault && <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-xs">principal</span>}
              </p>
              <p className="mt-1 text-muted">
                {a.recipient} — {a.street}, {a.number}
                {a.complement ? `, ${a.complement}` : ""} — {a.district}, {a.city}/{a.state} — CEP {a.cep}
              </p>
              <div className="mt-3 flex gap-4">
                {!a.isDefault && (
                  <form action={setDefaultAddressAction.bind(null, a.id)}>
                    <button className="text-sm font-bold text-brand hover:underline">Tornar principal</button>
                  </form>
                )}
                <ConfirmButton onConfirm={deleteAddressAction.bind(null, a.id)} confirmText="Excluir este endereço?">
                  Excluir
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="card p-6 sm:p-8">
        <h2 className="mb-5 text-3xl">Novo endereço</h2>
        <ActionForm action={saveAddressAction} submit="Salvar endereço" resetOnSuccess>
          <AddressFields defaults={{ recipient: u.name }} />
        </ActionForm>
      </div>
    </div>
  );
}
