// Cria (ou promove) um administrador.
// Uso: npm run create-admin -- email@dominio.com "Nome Completo"
// A senha é pedida no terminal (não fica no histórico do shell).
import { createInterface } from "node:readline/promises";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const [email, name = "Administrador"] = process.argv.slice(2);
if (!email || !email.includes("@")) {
  console.error('Uso: npm run create-admin -- email@dominio.com "Nome"');
  process.exit(1);
}

const db = new PrismaClient();
const rl = createInterface({ input: process.stdin, output: process.stdout });
const password = await rl.question("Senha (mín. 8 caracteres, letras e números): ");
rl.close();
if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
  console.error("Senha fraca. Use pelo menos 8 caracteres com letras e números.");
  process.exit(1);
}
const passwordHash = await bcrypt.hash(password, 12);
const u = await db.user.upsert({
  where: { email: email.toLowerCase() },
  create: { email: email.toLowerCase(), name, passwordHash, role: "ADMIN", termsAcceptedAt: new Date() },
  update: { role: "ADMIN", passwordHash },
});
console.log(`Admin pronto: ${u.email}. Entre em /entrar e ative o 2FA em /admin/seguranca.`);
await db.$disconnect();
