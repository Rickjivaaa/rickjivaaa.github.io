import "server-only";
import { db } from "./db";
import { getSettings } from "./settings";
import { onlyDigits } from "./cpf";

export type ShipOption = { id: string; label: string; cents: number; days?: number; pickupUnitId?: string };

type Item = { qty: number; weightGrams: number; unitCents: number; physical: boolean };

/**
 * Opções de frete. Sempre recalculadas no servidor (o preço nunca vem do navegador).
 * - Retirada grátis em qualquer unidade
 * - Melhor Envio (se MELHORENVIO_TOKEN estiver configurado)
 * - Frete fixo definido no admin (se > 0)
 */
export async function quoteShipping(cep: string, items: Item[]): Promise<ShipOption[]> {
  const physical = items.filter((i) => i.physical);
  if (!physical.length) return [{ id: "digital", label: "Sem frete (produto digital/serviço)", cents: 0 }];
  const s = await getSettings();
  const subtotal = physical.reduce((t, i) => t + i.unitCents * i.qty, 0);
  const free = s.shipping.freeAboveCents > 0 && subtotal >= s.shipping.freeAboveCents;
  const out: ShipOption[] = [];

  if (s.shipping.pickupEnabled) {
    const units = await db.unit.findMany({ where: { active: true }, orderBy: { order: "asc" } });
    for (const u of units) out.push({ id: `pickup:${u.id}`, label: `Retirar grátis — ${u.name}`, cents: 0, pickupUnitId: u.id });
  }

  const dest = onlyDigits(cep);
  if (dest.length === 8 && process.env.MELHORENVIO_TOKEN) {
    try {
      const base = process.env.MELHORENVIO_SANDBOX === "false" ? "https://melhorenvio.com.br" : "https://sandbox.melhorenvio.com.br";
      const res = await fetch(`${base}/api/v2/me/shipment/calculate`, {
        method: "POST",
        headers: { Authorization: `Bearer ${process.env.MELHORENVIO_TOKEN}`, "Content-Type": "application/json", Accept: "application/json", "User-Agent": "Freelaser Loja (contato via site)" },
        body: JSON.stringify({
          from: { postal_code: onlyDigits(process.env.SHIP_FROM_CEP || "") },
          to: { postal_code: dest },
          products: physical.map((i, n) => ({ id: String(n), width: 12, height: 8, length: 16, weight: Math.max(0.1, i.weightGrams / 1000), insurance_value: i.unitCents / 100, quantity: i.qty })),
        }),
        signal: AbortSignal.timeout(8000),
      });
      const data = (await res.json()) as { id: number; name: string; price?: string; custom_price?: string; delivery_time?: number; error?: string; company?: { name: string } }[];
      for (const q of Array.isArray(data) ? data : []) {
        if (q.error || !q.price) continue;
        const cents = Math.round(Number(q.custom_price ?? q.price) * 100);
        out.push({ id: `me:${q.id}`, label: `${q.company?.name ?? ""} ${q.name}`.trim(), cents: free ? 0 : cents, days: q.delivery_time });
      }
    } catch (e) {
      console.error("[frete] Melhor Envio indisponível:", e);
    }
  }

  if (dest.length === 8 && s.shipping.fixedCents > 0) out.push({ id: "fixed", label: "Entrega padrão", cents: free ? 0 : s.shipping.fixedCents });
  return out;
}
