import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { decryptCpf } from "@/lib/crypto";

// Portabilidade (LGPD art. 18): exporta os dados do próprio usuário.
export async function GET() {
  const u = await getCurrentUser();
  if (!u) return new Response("Não autorizado", { status: 401 });
  const [addresses, appointments, orders, coupons, credits, comments] = await Promise.all([
    db.address.findMany({ where: { userId: u.id } }),
    db.appointment.findMany({ where: { userId: u.id }, include: { unit: { select: { name: true } }, service: { select: { name: true } } } }),
    db.order.findMany({ where: { userId: u.id }, include: { items: true } }),
    db.coupon.findMany({ where: { userId: u.id } }),
    db.sessionCredit.findMany({ where: { userId: u.id } }),
    db.comment.findMany({ where: { userId: u.id } }),
  ]);
  const data = {
    exportadoEm: new Date().toISOString(),
    cadastro: { nome: u.name, email: u.email, telefone: u.phone, cpf: u.cpfEnc ? decryptCpf(u.cpfEnc) : null, nascimento: u.birthDate, genero: u.gender, aceiteTermos: u.termsAcceptedAt, marketing: u.marketingOptIn, criadoEm: u.createdAt },
    enderecos: addresses,
    agendamentos: appointments,
    pedidos: orders,
    cupons: coupons,
    creditos: credits,
    comentarios: comments,
  };
  return new Response(JSON.stringify(data, null, 2), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="meus-dados-freelaser.json"', "Cache-Control": "no-store" },
  });
}
