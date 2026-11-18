import "server-only";
import { headers } from "next/headers";
import { db } from "./db";

// Limite por janela fixa guardado no banco (funciona em ambiente serverless).
export async function rateLimit(key: string, max: number, windowSec: number): Promise<boolean> {
  const now = new Date();
  const since = new Date(now.getTime() - windowSec * 1000);
  const row = await db.$transaction(async (tx) => {
    const cur = await tx.rateLimit.findUnique({ where: { key } });
    if (!cur || cur.windowStart < since) {
      return tx.rateLimit.upsert({ where: { key }, create: { key, count: 1, windowStart: now }, update: { count: 1, windowStart: now } });
    }
    return tx.rateLimit.update({ where: { key }, data: { count: { increment: 1 } } });
  });
  return row.count <= max;
}

export async function clientIp(): Promise<string> {
  const h = await headers();
  // IP vindo do proxy de confiança (Cloudflare/nginx) antes do x-forwarded-for, que o cliente pode forjar
  return h.get("cf-connecting-ip") || h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
