"use server";

import { onOrderCanceled } from "@/lib/rewards";
import { db } from "@/lib/db";
import { adminRun, AdminError, fd } from "@/lib/admin";
import { slugify, ORDER_STATUS } from "@/lib/format";
import { emailLayout, queueEmail } from "@/lib/email";
import { refundPayment } from "@/lib/payments";
import type { FormState } from "@/lib/validation";
import type { CouponType, OrderStatus, ProductType } from "@prisma/client";

export async function saveProduct(id: string | null, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun(id ? "editar" : "criar", "produto", async () => {
    const price = f.money("price");
    if (f.s("name").length < 2 || price == null || price <= 0) throw new AdminError("Informe nome e preço.");
    const type = f.s("type") as ProductType;
    if (!["PHYSICAL", "PACKAGE", "GIFT_CARD"].includes(type)) throw new AdminError("Tipo inválido.");
    const media: { url: string }[] = JSON.parse(f.s("images") || "[]");
    const variants: { id?: string; name: string; price: string; stock: string }[] = JSON.parse(f.s("variants") || "[]");
    const sale = f.money("salePrice");
    const data = {
      name: f.s("name"),
      type,
      description: f.s("description"),
      priceCents: price,
      salePriceCents: sale && sale < price ? sale : null,
      stock: Math.max(0, f.int("stock")),
      images: media.map((m) => m.url),
      categoryId: f.opt("categoryId"),
      sessions: type === "PACKAGE" ? f.intOpt("sessions") : null,
      bodyAreaSlug: type === "PACKAGE" && !f.opt("serviceSlug") ? f.opt("bodyAreaSlug") : null,
      serviceSlug: type === "PACKAGE" ? f.opt("serviceSlug") : null,
      weightGrams: Math.max(1, f.int("weightGrams", 300)),
      active: f.bool("active"),
      featured: f.bool("featured"),
    };
    const p = id ? await db.product.update({ where: { id }, data }) : await db.product.create({ data: { ...data, slug: `${slugify(data.name)}-${Date.now().toString(36).slice(-4)}` } });

    // variações: atualiza, cria e remove as que saíram da lista
    const keep: string[] = [];
    for (const v of variants.filter((x) => x.name.trim())) {
      const vp = v.price ? Math.round(parseFloat(v.price.replace(/\./g, "").replace(",", ".")) * 100) : null;
      const vdata = { name: v.name.trim(), priceCents: Number.isFinite(vp) ? vp : null, stock: Math.max(0, parseInt(v.stock, 10) || 0) };
      if (v.id) {
        await db.productVariant.update({ where: { id: v.id }, data: vdata });
        keep.push(v.id);
      } else keep.push((await db.productVariant.create({ data: { ...vdata, productId: p.id } })).id);
    }
    const removed = await db.productVariant.findMany({ where: { productId: p.id, id: { notIn: keep } }, select: { id: true } });
    for (const r of removed) {
      const used = await db.orderItem.count({ where: { variantId: r.id } });
      if (used) await db.productVariant.update({ where: { id: r.id }, data: { stock: 0 } });
      else await db.productVariant.delete({ where: { id: r.id } });
    }
    return { id: p.id, data: { ...data, variants } };
  });
}

export async function saveCategory(id: string | null, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun(id ? "editar" : "criar", "categoria", async () => {
    if (!f.s("name")) throw new AdminError("Informe o nome.");
    const r = id ? await db.category.update({ where: { id }, data: { name: f.s("name") } }) : await db.category.create({ data: { name: f.s("name"), slug: slugify(f.s("name")), order: await db.category.count() } });
    return { id: r.id };
  });
}

export async function updateOrder(id: string, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun("editar", "pedido", async () => {
    const o = await db.order.findUniqueOrThrow({ where: { id }, include: { user: true } });
    const status = f.s("status") as OrderStatus;
    if (!(status in ORDER_STATUS)) throw new AdminError("Status inválido.");
    if (status === "PAID" && o.status === "AWAITING_PAYMENT") throw new AdminError("Para marcar como pago, aguarde a confirmação do Mercado Pago (webhook). Isso garante estoque e créditos corretos.");
    const tracking = f.opt("trackingCode");
    await db.order.update({ where: { id }, data: { status, trackingCode: tracking, notes: f.opt("notes") } });
    if (status === "CANCELED" || status === "REFUNDED") await onOrderCanceled(id);
    if (status !== o.status || tracking !== o.trackingCode) {
      await queueEmail({
        to: o.user.email,
        subject: `Pedido #${o.number}: ${ORDER_STATUS[status]}`,
        html: emailLayout(`Pedido #${o.number}`, `<p>Status atualizado: <b>${ORDER_STATUS[status]}</b>.</p>${tracking ? `<p>Código de rastreio: <b>${tracking}</b></p>` : ""}`, { label: "Ver pedido", href: `${process.env.APP_URL}/pedido/${o.id}` }),
      });
    }
    return { id, data: { status, tracking } };
  });
}

export async function refundOrder(id: string) {
  return adminRun("reembolsar", "pedido", async () => {
    const o = await db.order.findUniqueOrThrow({ where: { id } });
    if (!o.paidAt) throw new AdminError("Este pedido não foi pago.");
    await refundPayment(o.paymentRef);
    await db.order.update({ where: { id }, data: { status: "REFUNDED" } });
    await onOrderCanceled(id);
    return { id };
  }, "Reembolso solicitado. Revise créditos/estoque manualmente se necessário.");
}

export async function saveCoupon(id: string | null, _: FormState, form: FormData) {
  const f = fd(form);
  return adminRun(id ? "editar" : "criar", "cupom", async () => {
    const code = f.s("code").toUpperCase().replace(/[^A-Z0-9-]/g, "");
    if (code.length < 3) throw new AdminError("Código muito curto.");
    const type = f.s("type") as CouponType;
    const value = type === "FIXED" ? (f.money("value") ?? 0) : f.int("value");
    if (type === "PERCENT" && (value <= 0 || value > 100)) throw new AdminError("Porcentagem entre 1 e 100.");
    const data = {
      code,
      type,
      value,
      description: f.s("description") || code,
      minOrderCents: f.money("minOrder") ?? 0,
      startsAt: f.date("startsAt"),
      expiresAt: f.date("expiresAt"),
      maxUses: f.intOpt("maxUses"),
      active: f.bool("active"),
      rules: f.opt("rules"),
    };
    const r = id ? await db.coupon.update({ where: { id }, data }) : await db.coupon.create({ data });
    return { id: r.id, data };
  });
}
