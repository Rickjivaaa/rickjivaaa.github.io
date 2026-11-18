import { z } from "zod";
import { isValidCpf, onlyDigits } from "./cpf";

export const passwordSchema = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres")
  .max(100)
  .regex(/[A-Za-z]/, "Use pelo menos uma letra")
  .regex(/\d/, "Use pelo menos um número");

export const phoneSchema = z
  .string()
  .transform(onlyDigits)
  .refine((v) => v.length === 10 || v.length === 11, "Telefone inválido (com DDD)");

export const cpfSchema = z
  .string()
  .transform(onlyDigits)
  .refine(isValidCpf, "CPF inválido");

export const registerSchema = z.object({
  name: z.string().trim().min(3, "Informe seu nome completo").max(80),
  email: z.string().trim().toLowerCase().email("E-mail inválido").max(120),
  cpf: cpfSchema,
  phone: phoneSchema,
  gender: z.enum(["FEMALE", "MALE"], { errorMap: () => ({ message: "Escolha uma opção" }) }),
  password: passwordSchema,
  acceptTerms: z.literal("on", { errorMap: () => ({ message: "É preciso aceitar os termos e a política de privacidade" }) }),
  marketingOptIn: z.string().optional(),
  referral: z.string().max(20).optional(), // código de indicação (Jornada)
  website: z.string().max(0, "Bot detectado").optional(), // honeypot
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("E-mail inválido"),
  password: z.string().min(1, "Informe a senha").max(100),
});

export const addressSchema = z.object({
  label: z.string().trim().max(30).default("Casa"),
  recipient: z.string().trim().min(3).max(80),
  cep: z.string().transform(onlyDigits).refine((v) => v.length === 8, "CEP inválido"),
  street: z.string().trim().min(2).max(120),
  number: z.string().trim().min(1).max(10),
  complement: z.string().trim().max(60).optional(),
  district: z.string().trim().min(2).max(60),
  city: z.string().trim().min(2).max(60),
  state: z.string().trim().length(2).toUpperCase(),
});

export type FormState = { ok?: boolean; error?: string; fields?: Record<string, string>; message?: string; values?: Record<string, string> } | undefined;

/** Valores não sensíveis para repreencher o formulário após erro (nunca a senha). */
export function keepValues(fd: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, String(fd.get(k) ?? "")]));
}

export function fieldErrors(e: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const i of e.issues) out[String(i.path[0])] ??= i.message;
  return out;
}
