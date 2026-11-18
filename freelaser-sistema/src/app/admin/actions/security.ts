"use server";

import { db } from "@/lib/db";
import { adminRun, AdminError, fd } from "@/lib/admin";
import { admin2faRequired, verifyPassword } from "@/lib/auth";
import { encryptText } from "@/lib/crypto";
import { verifyTotp } from "@/lib/totp";
import type { FormState } from "@/lib/validation";

export async function enable2fa(_: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("ativar", "2FA", async (adminId) => {
    const secret = f.s("secret");
    if (!/^[A-Z2-7]{32}$/.test(secret)) throw new AdminError("Chave inválida. Recarregue a página.");
    if (!verifyTotp(secret, f.s("code"))) throw new AdminError("Código incorreto. Confira se o horário do celular está certo.");
    await db.user.update({ where: { id: adminId }, data: { totpSecretEnc: encryptText(secret) } });
    return { id: adminId };
  }, "2FA ativado! Nos próximos logins o código será pedido.", true);
}

export async function disable2fa(_: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("desativar", "2FA", async (adminId) => {
    if (admin2faRequired()) throw new AdminError("O 2FA é obrigatório para administradores e não pode ser desativado.");
    const me = await db.user.findUniqueOrThrow({ where: { id: adminId } });
    if (!(await verifyPassword(f.s("password"), me.passwordHash))) throw new AdminError("Senha incorreta.");
    await db.user.update({ where: { id: adminId }, data: { totpSecretEnc: null } });
    return { id: adminId };
  }, "2FA desativado.");
}
