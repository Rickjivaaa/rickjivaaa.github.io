// API do aplicativo (Expo). Mesmo banco, mesmas contas e mesmas regras do site.
// Cliente: Authorization: Bearer <token> (obtido em auth/login ou auth/register).
// Admin: as rotas admin/* exigem usuário com papel ADMIN, verificado aqui no servidor.
import type { AppointmentStatus, CommentStatus, OrderStatus, User } from "@prisma/client";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { audit } from "@/lib/audit";
import { checkCredentials, createCustomer } from "@/lib/accounts";
import { needs2fa } from "@/lib/auth";
import { ApiError, fail, issueToken, ok, publicUser, reqIp, revokeToken, tokenSessionId, tokenUser } from "@/lib/mobile-api";
import { getSettings, saveSettings } from "@/lib/settings";
import { getUnits } from "@/lib/queries";
import { bookingOptions } from "@/lib/booking-options";
import { bookAppointment, BookingError, cancelAppointment, getSlots, todayLocal } from "@/lib/booking";
import { localDate, localTime, toUtc } from "@/lib/slots";
import { hoursText, ORDER_STATUS } from "@/lib/format";
import { emailLayout, queueEmail } from "@/lib/email";
import { onAppointmentDone, onOrderCanceled, rewardsView } from "@/lib/rewards";
import { addAddress, changePassword, deleteAddress, profileView, setDefaultAddress, setMarketing, updateProfile } from "@/lib/profile";
import { addToCart, cashbackPreview, placeOrder, setCartQty } from "@/lib/checkout";
import { cartSummary, effectivePrice, getCart } from "@/lib/shop";
import { quoteShipping } from "@/lib/shipping";
import { confirmOrderPaid, createPaymentLink, paymentsSimulated } from "@/lib/payments";

type Ctx = { req: Request; user: User; params: Record<string, string>; body: Record<string, unknown>; query: URLSearchParams };
type Handler = (c: Ctx) => Promise<unknown>;
type Route = { method: string; path: string; auth: "none" | "user" | "admin"; fn: Handler };

const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const routes: Route[] = [];
const on = (method: string, path: string, auth: Route["auth"], fn: Handler) => routes.push({ method, path, auth, fn });

/* ---------------- Conta ---------------- */

on("POST", "auth/login", "none", async ({ req, body }) => {
  const r = await checkCredentials(body, reqIp(req));
  if ("error" in r) throw new ApiError(401, r.error, r.fields);
  return { token: await issueToken(r.user.id), user: publicUser(r.user) };
});

on("POST", "auth/register", "none", async ({ req, body }) => {
  const r = await createCustomer({ ...body, acceptTerms: body.acceptTerms ? "on" : undefined, marketingOptIn: body.marketingOptIn ? "on" : undefined }, reqIp(req));
  if ("error" in r) throw new ApiError(400, r.error, r.fields);
  return { token: await issueToken(r.user.id), user: publicUser(r.user) };
});

on("POST", "auth/logout", "user", async ({ req }) => {
  await revokeToken(req);
  return { ok: true };
});

on("GET", "me", "user", async ({ user }) => ({ user: publicUser(user) }));

/* ---------------- Conteúdo público do app ---------------- */

on("GET", "config", "none", async () => {
  const [s, units] = await Promise.all([getSettings(), getUnits()]);
  return {
    app: s.app,
    brand: { primary: s.brand.primary, accent: s.brand.accent },
    contact: { whatsapp: s.contact.whatsapp, whatsappMessage: s.contact.whatsappMessage, instagram: s.contact.instagram, sac: s.contact.sac },
    siteUrl: process.env.APP_URL,
    units: units.map((u) => ({ slug: u.slug, name: u.name, address: `${u.address}, ${u.city}/${u.state}`, hours: hoursText(u.hours), mapUrl: u.mapUrl })),
  };
});

/* ---------------- Cliente ---------------- */

on("GET", "home", "user", async ({ user }) => {
  const now = new Date();
  const [next, credits, coupons] = await Promise.all([
    db.appointment.findFirst({ where: { userId: user.id, status: { in: ["PENDING", "CONFIRMED"] }, startsAt: { gt: now } }, orderBy: { startsAt: "asc" }, include: { unit: true, service: true, areas: { include: { area: true } } } }),
    db.sessionCredit.findMany({ where: { userId: user.id } }),
    db.coupon.count({ where: { userId: user.id, active: true, usedCount: 0, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] } }),
  ]);
  const last = await db.appointment.findFirst({ where: { userId: user.id, status: "DONE" }, orderBy: { startsAt: "desc" } });
  return {
    next: next && { id: next.id, startsAt: next.startsAt, what: next.service.name + (next.areas.length ? ` · ${next.areas.map((a) => a.area.name).join(", ")}` : ""), unit: next.unit.name, status: next.status },
    sessionsLeft: credits.reduce((t, c) => t + Math.max(0, c.total - c.used), 0),
    coupons,
    // rotina pós-laser: aparece por 7 dias depois da última sessão concluída
    aftercareSince: last && now.getTime() - last.startsAt.getTime() < 7 * 864e5 ? last.startsAt : null,
  };
});

on("GET", "booking/options", "user", async ({ user, query }) => {
  const mode = query.get("mode") === "avaliacao" ? "avaliacao" : "pacotes";
  const [{ options, canEval, evalUsed, hasCpf, areas }, units] = await Promise.all([bookingOptions(user, mode, query.get("remarcar") ?? undefined), getUnits()]);
  return {
    options,
    canEval,
    evalUsed,
    hasCpf,
    areas: areas.map((a) => ({ slug: a.slug, name: a.name, gender: a.gender })),
    units: units.map((u) => ({ slug: u.slug, name: u.name, address: `${u.address}, ${u.city}`, maxAdvanceDays: u.maxAdvanceDays, closedDays: [0, 1, 2, 3, 4, 5, 6].filter((d) => !u.hours.some((h) => h.weekday === d && !h.closed)) })),
  };
});

on("GET", "booking/slots", "user", async ({ query }) => {
  const p = z.object({ unit: slug, service: slug, date, areas: z.string().default("") }).safeParse(Object.fromEntries(query));
  if (!p.success) throw new ApiError(400, "Parâmetros inválidos.");
  const areas = p.data.areas.split(",").filter(Boolean);
  return { slots: await getSlots(p.data.unit, p.data.service, areas, p.data.date).catch(() => []) };
});

on("POST", "booking", "user", async ({ user, body }) => {
  const p = z
    .object({ unit: slug, service: slug, gender: z.enum(["FEMALE", "MALE"]), areas: z.array(slug).max(30).default([]), date, time: z.string().regex(/^\d{2}:\d{2}$/), notes: z.string().max(300).optional(), creditId: z.string().max(40).optional(), rescheduleId: z.string().max(40).optional() })
    .safeParse(body);
  if (!p.success) throw new ApiError(400, "Dados inválidos.");
  const d = p.data;
  try {
    const a = await bookAppointment({ unitSlug: d.unit, serviceSlug: d.service, gender: d.gender, areaSlugs: d.areas, date: d.date, time: d.time, notes: d.notes, userId: user.id, useCreditId: d.creditId, rescheduleId: d.rescheduleId });
    revalidatePath("/conta");
    return { id: a.id, startsAt: a.startsAt };
  } catch (e) {
    if (e instanceof BookingError) throw new ApiError(409, e.message);
    throw e;
  }
});

on("GET", "appointments", "user", async ({ user }) => {
  const s = await getSettings();
  const list = await db.appointment.findMany({ where: { userId: user.id }, orderBy: { startsAt: "desc" }, take: 50, include: { unit: true, service: true, areas: { include: { area: true } } } });
  return {
    cancelMinHours: s.booking.cancelMinHours,
    items: list.map((a) => ({ id: a.id, startsAt: a.startsAt, status: a.status, what: a.service.name + (a.areas.length ? ` · ${a.areas.map((x) => x.area.name).join(", ")}` : ""), unit: a.unit.name, usesCredit: !!a.creditId })),
  };
});

on("POST", "appointments/:id/cancel", "user", async ({ user, params }) => {
  const s = await getSettings();
  try {
    await cancelAppointment(params.id, user.id, s.booking.cancelMinHours);
  } catch (e) {
    if (e instanceof BookingError) throw new ApiError(409, e.message);
    throw e;
  }
  return { ok: true };
});

on("GET", "credits", "user", async ({ user }) => {
  const list = await db.sessionCredit.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  return { items: list.map((c) => ({ id: c.id, label: c.label, total: c.total, used: c.used, expiresAt: c.expiresAt })) };
});

on("GET", "coupons", "user", async ({ user }) => {
  const list = await db.coupon.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } });
  const now = new Date();
  return { items: list.map((c) => ({ code: c.code, description: c.description, expiresAt: c.expiresAt, usable: c.active && (!c.expiresAt || c.expiresAt > now) && (c.maxUses == null || c.usedCount < c.maxUses) })) };
});

on("GET", "orders", "user", async ({ user }) => {
  const list = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 30 });
  return { items: list.map((o) => ({ id: o.id, number: o.number, totalCents: o.totalCents, status: o.status, statusLabel: ORDER_STATUS[o.status], createdAt: o.createdAt, trackingCode: o.trackingCode })) };
});

/* ---------------- Meus dados (mesmos campos da Área do Cliente do site) ---------------- */

const fromResult = (r: { ok: true } | { error: string; fields?: Record<string, string> }) => {
  if ("error" in r) throw new ApiError(400, r.error, r.fields);
  return { ok: true };
};

on("GET", "profile", "user", async ({ user }) => ({ profile: profileView(user) }));

on("PUT", "profile", "user", async ({ user, body }) => {
  fromResult(await updateProfile(user, body));
  revalidatePath("/conta");
  const fresh = await db.user.findUniqueOrThrow({ where: { id: user.id } });
  return { profile: profileView(fresh), user: publicUser(fresh) };
});

on("POST", "profile/password", "user", async ({ req, user, body }) => fromResult(await changePassword(user, body.current, body.password, tokenSessionId(req))));

on("PUT", "profile/privacy", "user", async ({ user, body }) => {
  await setMarketing(user, body.marketingOptIn === true);
  return { ok: true };
});

on("GET", "addresses", "user", async ({ user }) => ({ items: await db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { id: "asc" }] }) }));

on("POST", "addresses", "user", async ({ user, body }) => {
  fromResult(await addAddress(user, body));
  revalidatePath("/conta/enderecos");
  return { ok: true };
});

on("POST", "addresses/:id/default", "user", async ({ user, params }) => {
  await setDefaultAddress(user, params.id);
  return { ok: true };
});

on("POST", "addresses/:id/delete", "user", async ({ user, params }) => {
  await deleteAddress(user, params.id);
  return { ok: true };
});

/* ---------------- Loja (o carrinho é o mesmo do site) ---------------- */

on("GET", "shop", "user", async ({ query }) => {
  const cats = await db.category.findMany({ orderBy: { order: "asc" } });
  // sem aba "Tudo": padrão = Pacotes
  const active = cats.find((c) => c.slug === query.get("cat")) ?? cats.find((c) => c.slug === "pacotes") ?? cats[0];
  const products = await db.product.findMany({ where: { active: true, categoryId: active?.id }, orderBy: [{ featured: "desc" }, { createdAt: "desc" }], include: { variants: true } });
  return {
    categories: cats.map((c) => ({ slug: c.slug, name: c.name })),
    active: active?.slug ?? null,
    items: products.map((p) => ({
      slug: p.slug,
      name: p.name,
      image: p.images[0] ?? null,
      priceCents: p.priceCents,
      finalCents: effectivePrice(p),
      type: p.type,
      soldOut: p.type === "PHYSICAL" && (p.variants.length ? p.variants.every((v) => v.stock <= 0) : p.stock <= 0),
    })),
  };
});

on("GET", "shop/product", "user", async ({ query }) => {
  const s = slug.safeParse(query.get("slug"));
  if (!s.success) throw new ApiError(400, "Produto inválido.");
  const p = await db.product.findFirst({ where: { slug: s.data, active: true }, include: { variants: true } });
  if (!p) throw new ApiError(404, "Produto indisponível.");
  const physical = p.type === "PHYSICAL";
  return {
    product: {
      id: p.id,
      slug: p.slug,
      name: p.name,
      description: p.description,
      images: p.images,
      type: p.type,
      sessions: p.sessions,
      priceCents: p.priceCents,
      finalCents: effectivePrice(p),
      stock: physical ? p.stock : 99,
      variants: p.variants.map((v) => ({ id: v.id, name: v.name, finalCents: effectivePrice(p, v), stock: physical ? v.stock : 99 })),
    },
  };
});

on("POST", "cart", "user", async ({ user, body }) => {
  const r = await addToCart(user, String(body.productId ?? ""), typeof body.variantId === "string" ? body.variantId : null, Number(body.qty ?? 1));
  if (!r.ok) throw new ApiError(409, r.error);
  revalidatePath("/", "layout");
  return { ok: true };
});

on("POST", "cart/:id", "user", async ({ user, params, body }) => {
  await setCartQty(user, params.id, Number(body.qty ?? 0));
  revalidatePath("/", "layout");
  return { ok: true };
});

/** Carrinho + frete + cupom + Free Cash, tudo calculado no servidor. */
on("POST", "checkout/preview", "user", async ({ user, body }) => {
  const [cart, addresses] = await Promise.all([getCart(user.id), db.address.findMany({ where: { userId: user.id }, orderBy: [{ isDefault: "desc" }, { id: "asc" }] })]);
  // endereço escolhido (ou o principal): o frete é cotado para o CEP dele
  const addr = addresses.find((a) => a.id === body.addressId) ?? addresses[0] ?? null;
  const shipping = cart.length ? await quoteShipping(addr?.cep ?? "", cart) : [];
  const ship = shipping.find((o) => o.id === body.shippingId) ?? (shipping.length === 1 ? shipping[0] : null);
  const coupon = typeof body.coupon === "string" && body.coupon.trim() ? body.coupon : null;
  const { totals } = await cartSummary(user.id, coupon, ship?.cents ?? 0);
  const cash = await cashbackPreview(user.id, totals.total);
  const use = body.useCashback === true ? cash.usable : 0;
  return {
    items: cart.map((i) => ({ id: i.id, name: i.name, image: i.image, unitCents: i.unitCents, qty: i.qty, stock: i.stock, physical: i.physical })),
    shipping,
    shippingId: ship?.id ?? null,
    addressId: addr?.id ?? null,
    totals: { ...totals, cashback: use, total: totals.total - use },
    cashback: { ...cash, earnCents: cash.enabled ? Math.floor(((totals.subtotal - totals.discount - use) * cash.earnPercent) / 100) : 0 },
    addresses,
  };
});

on("POST", "checkout", "user", async ({ user, body }) => {
  const r = await placeOrder(user, body as never, "app");
  if (!r.ok) throw new ApiError(409, r.error);
  revalidatePath("/", "layout");
  // no modo de testes não há página do Mercado Pago: o app mostra o pagamento simulado
  return { orderId: r.orderId, payUrl: paymentsSimulated() ? null : r.url, simulated: paymentsSimulated() };
});

on("GET", "orders/:id", "user", async ({ user, params }) => {
  const o = await db.order.findFirst({ where: { id: params.id, userId: user.id }, include: { items: true } });
  if (!o) throw new ApiError(404, "Pedido não encontrado.");
  return {
    order: {
      id: o.id,
      number: o.number,
      status: o.status,
      statusLabel: ORDER_STATUS[o.status],
      channel: o.channel,
      createdAt: o.createdAt,
      subtotalCents: o.subtotalCents,
      discountCents: o.discountCents - o.cashbackUsedCents,
      cashbackUsedCents: o.cashbackUsedCents,
      shippingCents: o.shippingCents,
      totalCents: o.totalCents,
      shippingLabel: o.shippingLabel,
      trackingCode: o.trackingCode,
      hasPackage: o.items.some((i) => i.type === "PACKAGE"),
      items: o.items.map((i) => ({ name: i.name, qty: i.qty, unitCents: i.unitCents })),
      simulated: paymentsSimulated(),
    },
  };
});

/** Link de pagamento do Mercado Pago ("segunda via") para pedido aguardando pagamento. */
on("POST", "orders/:id/pay", "user", async ({ user, params }) => {
  const o = await db.order.findFirst({ where: { id: params.id, userId: user.id, status: "AWAITING_PAYMENT" } });
  if (!o) throw new ApiError(404, "Pedido não encontrado ou já pago.");
  if (paymentsSimulated()) return { payUrl: null, simulated: true };
  return { payUrl: await createPaymentLink(o.id), simulated: false };
});

/** Só existe sem credenciais do Mercado Pago (modo de testes), igual ao site. */
on("POST", "orders/:id/simulate-pay", "user", async ({ user, params, body }) => {
  if (!paymentsSimulated()) throw new ApiError(403, "Pagamento simulado desativado.");
  const o = await db.order.findFirst({ where: { id: params.id, userId: user.id, status: "AWAITING_PAYMENT" } });
  if (!o) throw new ApiError(404, "Pedido não encontrado ou já pago.");
  const method = ["pix", "cartao", "boleto"].includes(String(body.method)) ? String(body.method) : "pix";
  await confirmOrderPaid(o.id, `SIM-${o.number}`, method, `sim:${o.id}`);
  return { ok: true };
});

/* ---------------- Free Cash e Jornada ---------------- */

on("GET", "rewards", "user", async ({ user }) => rewardsView(user.id));

/* ---------------- Admin (dentro do app) ---------------- */

on("GET", "admin/dashboard", "admin", async () => {
  const today = todayLocal();
  const from = toUtc(today, "00:00");
  const to = new Date(from.getTime() + 864e5);
  const [appts, orders, users, pendingComments, awaiting] = await Promise.all([
    db.appointment.count({ where: { startsAt: { gte: from, lt: to }, status: { not: "CANCELED" } } }),
    db.order.findMany({ where: { createdAt: { gte: from, lt: to } } }),
    db.user.count({ where: { createdAt: { gte: from, lt: to }, role: "CUSTOMER" } }),
    db.comment.count({ where: { status: "PENDING" } }),
    db.order.count({ where: { status: { in: ["PAID", "PREPARING"] } } }),
  ]);
  return { today, appts, orders: orders.length, paidCents: orders.filter((o) => o.paidAt).reduce((t, o) => t + o.totalCents, 0), newUsers: users, pendingComments, ordersToHandle: awaiting };
});

on("GET", "admin/agenda", "admin", async ({ query }) => {
  const day = date.safeParse(query.get("date")).success ? query.get("date")! : todayLocal();
  const from = toUtc(day, "00:00");
  const unit = query.get("unit");
  const list = await db.appointment.findMany({
    where: { startsAt: { gte: from, lt: new Date(from.getTime() + 864e5) }, ...(unit ? { unit: { slug: unit } } : {}) },
    orderBy: { startsAt: "asc" },
    include: { unit: true, service: true, user: true, lead: true, areas: { include: { area: true } } },
  });
  return {
    date: day,
    items: list.map((a) => ({
      id: a.id,
      time: `${localTime(a.startsAt)}–${localTime(a.endsAt)}`,
      date: localDate(a.startsAt),
      who: a.user?.name ?? a.lead?.name ?? "—",
      phone: a.user?.phone ?? a.lead?.phone ?? null,
      what: a.service.name + (a.areas.length ? ` · ${a.areas.map((x) => x.area.name).join(", ")}` : ""),
      unit: a.unit.name,
      status: a.status,
      usesCredit: !!a.creditId,
    })),
  };
});

const APPT: AppointmentStatus[] = ["PENDING", "CONFIRMED", "DONE", "CANCELED", "NO_SHOW"];
on("POST", "admin/appointments/:id/status", "admin", async ({ user, params, body }) => {
  const status = body.status as AppointmentStatus;
  if (!APPT.includes(status)) throw new ApiError(400, "Status inválido.");
  const a = await db.appointment.findUnique({ where: { id: params.id } });
  if (!a) throw new ApiError(404, "Agendamento não encontrado.");
  await db.$transaction(async (tx) => {
    await tx.appointment.update({ where: { id: a.id }, data: { status } });
    // cancelar devolve o crédito do pacote; reativar consome de novo
    if (a.creditId && status === "CANCELED" && a.status !== "CANCELED") await tx.sessionCredit.update({ where: { id: a.creditId }, data: { used: { decrement: 1 } } });
    if (a.creditId && a.status === "CANCELED" && status !== "CANCELED") await tx.sessionCredit.update({ where: { id: a.creditId }, data: { used: { increment: 1 } } });
  });
  if (status === "DONE") await onAppointmentDone(a.id);
  await audit(user.id, "status (app)", "agendamento", a.id, { from: a.status, to: status });
  return { ok: true };
});

on("GET", "admin/orders", "admin", async ({ query }) => {
  const st = query.get("status");
  const list = await db.order.findMany({ where: st && st in ORDER_STATUS ? { status: st as OrderStatus } : {}, orderBy: { createdAt: "desc" }, take: 50, include: { user: true, items: true } });
  return {
    statuses: ORDER_STATUS,
    items: list.map((o) => ({ id: o.id, number: o.number, customer: o.user.name, totalCents: o.totalCents, status: o.status, statusLabel: ORDER_STATUS[o.status], shipping: o.shippingLabel, trackingCode: o.trackingCode, createdAt: o.createdAt, items: o.items.map((i) => `${i.qty}× ${i.name}`) })),
  };
});

on("POST", "admin/orders/:id", "admin", async ({ user, params, body }) => {
  const o = await db.order.findUnique({ where: { id: params.id }, include: { user: true } });
  if (!o) throw new ApiError(404, "Pedido não encontrado.");
  const status = (body.status as OrderStatus) ?? o.status;
  if (!(status in ORDER_STATUS)) throw new ApiError(400, "Status inválido.");
  if (status === "PAID" && o.status === "AWAITING_PAYMENT") throw new ApiError(409, "O pagamento é confirmado automaticamente pelo Mercado Pago.");
  const tracking = typeof body.trackingCode === "string" ? body.trackingCode.trim().slice(0, 40) || null : o.trackingCode;
  await db.order.update({ where: { id: o.id }, data: { status, trackingCode: tracking } });
  if ((status === "CANCELED" || status === "REFUNDED") && status !== o.status) await onOrderCanceled(o.id);
  if (status !== o.status || tracking !== o.trackingCode) {
    await queueEmail({
      to: o.user.email,
      subject: `Pedido #${o.number}: ${ORDER_STATUS[status]}`,
      html: emailLayout(`Pedido #${o.number}`, `<p>Status atualizado: <b>${ORDER_STATUS[status]}</b>.</p>${tracking ? `<p>Código de rastreio: <b>${tracking}</b></p>` : ""}`, { label: "Ver pedido", href: `${process.env.APP_URL}/pedido/${o.id}` }),
    });
  }
  await audit(user.id, "editar (app)", "pedido", o.id, { status, tracking });
  return { ok: true };
});

on("GET", "admin/comments", "admin", async () => {
  const list = await db.comment.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "desc" }, take: 50, include: { user: true, post: true } });
  return { items: list.map((c) => ({ id: c.id, text: c.text, author: c.user.name, post: c.post.title, createdAt: c.createdAt })) };
});

on("POST", "admin/comments/:id", "admin", async ({ user, params, body }) => {
  const status = body.status as CommentStatus;
  if (status !== "APPROVED" && status !== "REJECTED") throw new ApiError(400, "Status inválido.");
  await db.comment.update({ where: { id: params.id }, data: { status } });
  if (status === "APPROVED") await db.commentReport.deleteMany({ where: { commentId: params.id } });
  await audit(user.id, "moderar (app)", "comentário", params.id, { status });
  revalidatePath("/blog");
  return { ok: true };
});

const appConfigSchema = z.object({
  bannerEnabled: z.boolean(),
  bannerTitle: z.string().trim().max(60),
  bannerText: z.string().trim().max(160),
  bannerCta: z.enum(["avaliacao", "agenda", "loja", "site"]),
  notice: z.string().trim().max(160),
  showShop: z.boolean(),
  aftercare: z.array(z.object({ title: z.string().trim().min(2).max(60), when: z.string().trim().max(40) })).max(10),
});

on("GET", "admin/app-config", "admin", async () => ({ app: (await getSettings()).app }));

on("PUT", "admin/app-config", "admin", async ({ user, body }) => {
  const p = appConfigSchema.safeParse(body);
  if (!p.success) throw new ApiError(400, "Confira os campos do app.");
  await saveSettings("app", p.data);
  await audit(user.id, "editar (app)", "conteúdo do app", null, p.data);
  return { ok: true, app: p.data };
});

const rewardsSchema = z.object({
  cashbackEnabled: z.boolean(),
  cashbackName: z.string().trim().min(2).max(30),
  cashbackPercent: z.number().int().min(0).max(50),
  cashbackMaxUsePercent: z.number().int().min(0).max(90),
  cashbackValidityDays: z.number().int().min(7).max(730),
  journeyEnabled: z.boolean(),
  pointsPerSession: z.number().int().min(0).max(5000),
  pointsPerReferral: z.number().int().min(0).max(5000),
  pointsPerAppOrder: z.number().int().min(0).max(5000),
  steps: z.array(z.object({ points: z.number().int().min(1).max(100000), title: z.string().trim().min(2).max(40), rewardCents: z.number().int().min(0).max(100000) })).max(10),
});

on("GET", "admin/rewards", "admin", async () => ({ rewards: (await getSettings()).rewards }));

on("PUT", "admin/rewards", "admin", async ({ user, body }) => {
  const p = rewardsSchema.safeParse(body);
  if (!p.success) throw new ApiError(400, "Confira os campos do Free Cash e da Jornada.");
  const rewards = { ...p.data, steps: [...p.data.steps].sort((a, b) => a.points - b.points) };
  await saveSettings("rewards", rewards);
  await audit(user.id, "editar (app)", "Free Cash e Jornada", null, rewards);
  return { ok: true, rewards };
});

/* ---------------- Roteador ---------------- */

function match(pattern: string, path: string): Record<string, string> | null {
  const a = pattern.split("/");
  const b = path.split("/");
  if (a.length !== b.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(":")) {
      if (!/^[a-z0-9]{10,40}$/.test(b[i])) return null;
      params[a[i].slice(1)] = b[i];
    } else if (a[i] !== b[i]) return null;
  }
  return params;
}

async function handle(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  for (const r of routes) {
    if (r.method !== req.method) continue;
    const p = match(r.path, path);
    if (!p) continue;
    try {
      let user = null as User | null;
      if (r.auth !== "none") {
        user = await tokenUser(req);
        if (!user) return fail(401, "Sessão expirada. Entre de novo.");
        if (r.auth === "admin" && user.role !== "ADMIN") return fail(403, "Acesso restrito ao administrador.");
        if (r.auth === "admin" && needs2fa(user)) return fail(403, "Ative a verificação em duas etapas no painel do site (Segurança) para usar o admin no app.");
      }
      const body = req.method === "GET" ? {} : ((await req.json().catch(() => ({}))) as Record<string, unknown>);
      return ok(await r.fn({ req, user: user!, params: p, body: body ?? {}, query: new URL(req.url).searchParams }));
    } catch (e) {
      if (e instanceof ApiError) return fail(e.status, e.message, e.fields);
      console.error("[api/mobile]", e);
      return fail(500, "Erro inesperado. Tente de novo.");
    }
  }
  return fail(404, "Rota não encontrada.");
}

export { handle as GET, handle as POST, handle as PUT };

/** Preflight do navegador (app rodando como web). Tokens no header, sem cookies: CORS aberto é seguro aqui. */
export function OPTIONS() {
  return new Response(null, { status: 204 });
}
