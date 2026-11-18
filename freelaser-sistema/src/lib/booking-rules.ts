// Regras de quem pode agendar o quê — funções puras (testadas em tests/unit.test.ts).

export const DEPILACAO = { FEMALE: "depilacao-feminina", MALE: "depilacao-masculina" } as const;

/** Status que "gastam" a avaliação grátis. Faltou ou cancelou libera uma nova avaliação. */
export const EVAL_BLOCKING = ["PENDING", "CONFIRMED", "DONE"] as const;

export type CreditLike = { serviceSlug: string | null; bodyAreaSlug: string | null; total: number; used: number; expiresAt: Date | null };

export function creditAvailable(c: CreditLike, now = new Date()): boolean {
  return c.used < c.total && (!c.expiresAt || c.expiresAt > now);
}

/**
 * O crédito cobre este agendamento?
 * - Pacote de estética: serviço exatamente igual.
 * - Pacote de depilação: serviço de depilação e, se o pacote tem área, só aquela área.
 */
export function creditCovers(c: CreditLike, service: { slug: string; usesBodyAreas: boolean }, areaSlugs: string[]): boolean {
  if (c.serviceSlug) return c.serviceSlug === service.slug;
  if (!service.usesBodyAreas || !areaSlugs.length) return false;
  return c.bodyAreaSlug ? areaSlugs.length === 1 && areaSlugs[0] === c.bodyAreaSlug : true;
}
