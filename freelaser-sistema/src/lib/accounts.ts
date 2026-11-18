import "server-only";
import { Prisma, type User } from "@prisma/client";
import { db } from "./db";
import { dummyHash, hashPassword, verifyPassword } from "./auth";
import { decryptText, encryptCpf, hashCpf } from "./crypto";
import { verifyTotp } from "./totp";
import { linkReferral } from "./rewards";
import { rateLimit } from "./rate-limit";
import { emailLayout, escapeHtml, queueEmail } from "./email";
import { fieldErrors, loginSchema, registerSchema } from "./validation";

// Regras de conta compartilhadas pelo site (cookie) e pelo app (token). Quem chama inicia a sessão.

export type AccountError = { error: string; fields?: Record<string, string> };
type Input = Record<string, unknown>;

export async function createCustomer(input: Input, ip: string): Promise<{ user: User } | AccountError> {
  if (!(await rateLimit(`register:${ip}`, 8, 3600))) return { error: "Muitas tentativas. Tente de novo mais tarde." };
  const parsed = registerSchema.safeParse(input);
  if (!parsed.success) return { error: "Confira os campos destacados.", fields: fieldErrors(parsed.error) };
  const d = parsed.data;

  const cpfHash = hashCpf(d.cpf);
  const exists = await db.user.findFirst({ where: { OR: [{ email: d.email }, { cpfHash }] }, select: { email: true } });
  if (exists) {
    return exists.email === d.email
      ? { error: "Já existe uma conta com este e-mail. Que tal entrar?", fields: { email: "E-mail já cadastrado" } }
      : { error: "Este CPF já está cadastrado. Entre com a sua conta.", fields: { cpf: "CPF já cadastrado" } };
  }
  try {
    const user = await db.user.create({
      data: {
        name: d.name,
        email: d.email,
        phone: d.phone,
        gender: d.gender,
        cpfHash,
        cpfEnc: encryptCpf(d.cpf),
        passwordHash: await hashPassword(d.password),
        termsAcceptedAt: new Date(),
        marketingOptIn: d.marketingOptIn === "on" || d.marketingOptIn === "true",
      },
    });
    await linkReferral(user.id, d.referral);
    await queueEmail({
      to: user.email,
      subject: "Bem-vindo(a) à Freelaser!",
      html: emailLayout(`Oi, ${escapeHtml(user.name.split(" ")[0])}!`, "<p>Sua conta foi criada. Agora você pode agendar, comprar na loja e acompanhar tudo pela Área do Cliente.</p>", {
        label: "Acessar minha conta",
        href: `${process.env.APP_URL}/conta`,
      }),
    });
    return { user };
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { error: "E-mail ou CPF já cadastrado." };
    throw e;
  }
}

/** Confere e-mail, senha e (se ativo) o código 2FA, com limite de tentativas. */
export async function checkCredentials(input: Input, ip: string): Promise<{ user: User } | AccountError> {
  const parsed = loginSchema.safeParse(input);
  if (!parsed.success) return { error: "Confira os campos.", fields: fieldErrors(parsed.error) };
  const okIp = await rateLimit(`login-ip:${ip}`, 30, 900);
  const okEmail = await rateLimit(`login:${parsed.data.email}`, 8, 900);
  if (!okIp || !okEmail) return { error: "Muitas tentativas. Aguarde 15 minutos e tente de novo." };

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  // compara mesmo sem usuário para não revelar quais e-mails existem pelo tempo de resposta
  const valid = await verifyPassword(parsed.data.password, user?.passwordHash ?? (await dummyHash()));
  if (!user || !valid) return { error: "E-mail ou senha incorretos." };
  if (user.totpSecretEnc) {
    const code = String(input.code ?? "");
    const secret = decryptText(user.totpSecretEnc);
    if (!code) return { error: "Digite o código de 6 dígitos do seu app autenticador.", fields: { code: "obrigatório" } };
    if (!secret || !verifyTotp(secret, code)) return { error: "Código inválido. Confira o horário do celular e tente de novo.", fields: { code: "inválido" } };
  }
  return { user };
}
