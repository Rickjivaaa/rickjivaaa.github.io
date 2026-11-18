"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { currentSessionId, destroySession, getCurrentUser, verifyPassword } from "@/lib/auth";
import { addAddress, changePassword, deleteAddress, setDefaultAddress, setMarketing, updateProfile } from "@/lib/profile";
import type { FormState } from "@/lib/validation";

async function me() {
  const u = await getCurrentUser();
  if (!u) redirect("/entrar?next=/conta");
  return u;
}

export async function updateProfileAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await updateProfile(await me(), Object.fromEntries(fd));
  if ("error" in r) return r;
  revalidatePath("/conta");
  return { ok: true, message: "Salvo!" };
}

export async function changePasswordAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await changePassword(await me(), fd.get("current"), fd.get("password"), await currentSessionId());
  return "error" in r ? r : { ok: true, message: "Senha alterada!" };
}

export async function saveAddressAction(_: FormState, fd: FormData): Promise<FormState> {
  const r = await addAddress(await me(), Object.fromEntries(fd));
  if ("error" in r) return r;
  revalidatePath("/conta/enderecos");
  revalidatePath("/checkout");
  return { ok: true, message: "Endereço salvo!" };
}

export async function deleteAddressAction(id: string) {
  await deleteAddress(await me(), id);
  revalidatePath("/conta/enderecos");
}

export async function setDefaultAddressAction(id: string) {
  await setDefaultAddress(await me(), id);
  revalidatePath("/conta/enderecos");
}

export async function updatePrivacyAction(_: FormState, fd: FormData): Promise<FormState> {
  await setMarketing(await me(), fd.get("marketingOptIn") === "on");
  return { ok: true, message: "Preferências salvas!" };
}

/** Exclui a conta (LGPD). Pedidos ficam anonimizados por obrigação fiscal; a jogada do mini game guarda só o hash do CPF. */
export async function deleteAccountAction(_: FormState, fd: FormData): Promise<FormState> {
  const u = await me();
  if (fd.get("confirm") !== "EXCLUIR") return { error: 'Digite EXCLUIR para confirmar.' };
  if (!(await verifyPassword(String(fd.get("password") || ""), u.passwordHash))) return { error: "Senha incorreta." };
  const hasOrders = (await db.order.count({ where: { userId: u.id } })) > 0;
  if (hasOrders) {
    // mantém o registro mínimo exigido para notas/pedidos, sem dados pessoais
    await db.$transaction([
      db.session.deleteMany({ where: { userId: u.id } }),
      db.address.deleteMany({ where: { userId: u.id } }),
      db.cartItem.deleteMany({ where: { userId: u.id } }),
      db.comment.deleteMany({ where: { userId: u.id } }),
      db.postLike.deleteMany({ where: { userId: u.id } }),
      db.gamePlay.updateMany({ where: { userId: u.id }, data: { userId: null } }),
      db.user.update({
        where: { id: u.id },
        data: { name: "Conta excluída", email: `excluido-${u.id}@anon.invalid`, phone: null, cpfHash: null, cpfEnc: null, birthDate: null, gender: null, marketingOptIn: false, passwordHash: "!" },
      }),
    ]);
  } else {
    await db.gamePlay.updateMany({ where: { userId: u.id }, data: { userId: null } });
    await db.user.delete({ where: { id: u.id } });
  }
  await destroySession();
  redirect("/?conta=excluida");
}
