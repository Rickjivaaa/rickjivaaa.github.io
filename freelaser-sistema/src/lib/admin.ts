import "server-only";
import { revalidatePath } from "next/cache";
import { assertAdmin } from "./auth";
import { audit } from "./audit";
import type { FormState } from "./validation";

/**
 * Envolve uma ação do painel: confere se é admin (no servidor), registra no histórico
 * e atualiza o cache do site. Erros viram mensagem amigável.
 */
export async function adminRun(action: string, entity: string, fn: (adminId: string) => Promise<{ id?: string | null; data?: unknown } | void>, message = "Salvo!", setup2fa = false): Promise<FormState> {
  const admin = await assertAdmin(setup2fa);
  try {
    const r = await fn(admin.id);
    await audit(admin.id, action, entity, r?.id ?? null, r?.data);
    revalidatePath("/", "layout");
    return { ok: true, message };
  } catch (e) {
    if (e instanceof AdminError) return { error: e.message };
    const code = (e as { code?: string }).code;
    if (code === "P2002") return { error: "Já existe um item com esse nome/código. Use outro." };
    if (code === "P2003") return { error: "Este item está em uso e não pode ser excluído. Desative-o em vez disso." };
    console.error(e);
    return { error: "Não foi possível salvar. Tente de novo." };
  }
}

export class AdminError extends Error {}

/** Lê campos do FormData com conversões simples. */
export function fd(form: FormData) {
  const s = (k: string) => String(form.get(k) ?? "").trim();
  return {
    s,
    opt: (k: string) => s(k) || null,
    int: (k: string, d = 0) => {
      const n = parseInt(s(k), 10);
      return Number.isFinite(n) ? n : d;
    },
    intOpt: (k: string) => {
      const v = s(k);
      if (!v) return null;
      const n = parseInt(v, 10);
      return Number.isFinite(n) ? n : null;
    },
    /** "R$ 1.234,56" ou "1234.56" -> centavos */
    money: (k: string): number | null => {
      const v = s(k).replace(/[^\d,.-]/g, "");
      if (!v) return null;
      const norm = v.includes(",") ? v.replace(/\./g, "").replace(",", ".") : v;
      const n = Math.round(parseFloat(norm) * 100);
      return Number.isFinite(n) ? n : null;
    },
    bool: (k: string) => form.get(k) === "on" || form.get(k) === "true",
    list: (k: string) => form.getAll(k).map(String).filter(Boolean),
    /** datetime-local/date do painel são horários de Salvador (-03:00), independente do fuso do servidor */
    date: (k: string) => {
      const v = s(k);
      if (!v) return null;
      if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return new Date(`${v}T00:00:00-03:00`);
      if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return new Date(`${v}:00-03:00`);
      return new Date(v);
    },
  };
}

export const centsToInput = (c: number | null | undefined) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));
