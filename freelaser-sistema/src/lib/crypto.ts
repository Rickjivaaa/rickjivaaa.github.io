import "server-only";
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes } from "node:crypto";
import { onlyDigits } from "./cpf";

function secret(name: "AUTH_SECRET" | "CPF_SECRET"): string {
  const v = process.env[name];
  if (!v || v.length < 32) throw new Error(`${name} ausente ou curto demais no .env`);
  return v;
}

export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString("base64url");
}

export function sha256(v: string): string {
  return createHash("sha256").update(v).digest("hex");
}

// Hash determinístico do CPF: permite índice UNIQUE sem guardar o número.
export function hashCpf(cpf: string): string {
  return createHmac("sha256", secret("CPF_SECRET")).update(onlyDigits(cpf)).digest("hex");
}

function cpfKey(): Buffer {
  return createHash("sha256").update("enc:" + secret("CPF_SECRET")).digest();
}

export function encryptText(text: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", cpfKey(), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64url")).join(".");
}

export function encryptCpf(cpf: string): string {
  return encryptText(onlyDigits(cpf));
}

export const decryptText = (payload: string) => decryptCpf(payload);

export function decryptCpf(payload: string): string | null {
  try {
    const [iv, tag, enc] = payload.split(".").map((p) => Buffer.from(p, "base64url"));
    const d = createDecipheriv("aes-256-gcm", cpfKey(), iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
  } catch {
    return null;
  }
}
