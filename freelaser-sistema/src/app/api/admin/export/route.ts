import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { audit } from "@/lib/audit";

// Exportação CSV (abre no Excel). Sem CPF: dado sensível fica fora das planilhas.
function csv(rows: (string | number | null | undefined)[][]): string {
  const cell = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // evita injeção de fórmula no Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  return "﻿" + rows.map((r) => r.map(cell).join(";")).join("\r\n");
}

export async function GET(req: Request) {
  const u = await getCurrentUser();
  if (!u || u.role !== "ADMIN") return new Response("Acesso negado", { status: 403 });
  const tipo = new URL(req.url).searchParams.get("tipo");
  let rows: (string | number | null)[][] = [];
  if (tipo === "clientes") {
    const users = await db.user.findMany({ orderBy: { createdAt: "desc" }, include: { _count: { select: { orders: true, appointments: true } } } });
    rows = [["Nome", "E-mail", "Telefone", "Cadastro", "Pedidos", "Agendamentos", "Aceita marketing"], ...users.map((x) => [x.name, x.email, x.phone, x.createdAt.toISOString().slice(0, 10), x._count.orders, x._count.appointments, x.marketingOptIn ? "sim" : "não"])];
  } else if (tipo === "leads") {
    const leads = await db.lead.findMany({ orderBy: { createdAt: "desc" } });
    rows = [["Nome", "Telefone", "E-mail", "Origem", "Data"], ...leads.map((l) => [l.name, l.phone, l.email, l.source, l.createdAt.toISOString().slice(0, 10)])];
  } else if (tipo === "jogo") {
    const plays = await db.gamePlay.findMany({ orderBy: { createdAt: "desc" }, include: { user: true, prize: true } });
    const codes = plays.map((p) => p.couponCode).filter((c): c is string => !!c);
    const coupons = await db.coupon.findMany({ where: { code: { in: codes } } });
    const used = new Map(coupons.map((c) => [c.code, c.usedCount > 0]));
    rows = [["Data", "Cliente", "E-mail", "Prêmio", "Cupom", "Cupom usado"], ...plays.map((p) => [p.createdAt.toISOString().slice(0, 16).replace("T", " "), p.user?.name ?? "(conta excluída)", p.user?.email ?? "", p.prize?.name ?? "—", p.couponCode, p.couponCode ? (used.get(p.couponCode) ? "sim" : "não") : ""])];
  } else return new Response("Tipo inválido", { status: 400 });
  await audit(u.id, "exportar", tipo, null);
  return new Response(csv(rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="freelaser-${tipo}-${new Date().toISOString().slice(0, 10)}.csv"`, "Cache-Control": "no-store" } });
}
