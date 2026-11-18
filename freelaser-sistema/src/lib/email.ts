import "server-only";
import { db } from "./db";

const APP_URL = () => process.env.APP_URL || "http://localhost:3000";

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Layout padrão dos e-mails transacionais, com logo e cores da marca. */
export function emailLayout(title: string, bodyHtml: string, cta?: { label: string; href: string }): string {
  return `<!doctype html><html><body style="margin:0;background:#FBFBFD;font-family:Arial,Helvetica,sans-serif;color:#1D1D1F">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border-radius:20px;overflow:hidden">
<tr><td style="background:#990099;padding:24px;text-align:center"><img src="${APP_URL()}/brand/logo-footer.png" alt="Freelaser Clinic" height="40"></td></tr>
<tr><td style="padding:32px">
<h1 style="margin:0 0 16px;font-size:24px;color:#990099">${esc(title)}</h1>
<div style="font-size:15px;line-height:1.6">${bodyHtml}</div>
${cta ? `<p style="margin:28px 0 0"><a href="${cta.href}" style="background:#FF9011;color:#1D1D1F;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:999px;display:inline-block">${esc(cta.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:20px 32px;background:#f4eef4;font-size:12px;color:#555;text-align:center">Freelaser Clinic® · Escolha ser Free.</td></tr>
</table></td></tr></table></body></html>`;
}

export { esc as escapeHtml };

/** Enfileira e tenta enviar. Nunca lança erro: falha de e-mail não pode desfazer pedido, jogada ou agendamento. */
export async function queueEmail(opts: { to: string; subject: string; html: string; ics?: string; sendAfter?: Date }) {
  try {
    const row = await db.emailOutbox.create({
      data: { to: opts.to, subject: opts.subject, html: opts.html, ics: opts.ics, sendAfter: opts.sendAfter ?? new Date() },
    });
    if (!opts.sendAfter || opts.sendAfter <= new Date()) await deliver(row.id).catch((e) => console.error("[email] falha no envio", e));
    return row;
  } catch (e) {
    console.error("[email] não foi possível enfileirar", e);
    return null;
  }
}

async function deliver(id: string) {
  const m = await db.emailOutbox.findUnique({ where: { id } });
  if (!m || m.status === "sent" || m.status === "logged") return;
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.log(`[email] (sem RESEND_API_KEY — apenas registrado) para=${m.to} assunto="${m.subject}"`);
    await db.emailOutbox.update({ where: { id }, data: { status: "logged", sentAt: new Date() } });
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: [m.to],
      subject: m.subject,
      html: m.html,
      attachments: m.ics ? [{ filename: "agendamento.ics", content: Buffer.from(m.ics).toString("base64") }] : undefined,
    }),
  });
  if (res.ok) await db.emailOutbox.update({ where: { id }, data: { status: "sent", sentAt: new Date() } });
  else await db.emailOutbox.update({ where: { id }, data: { status: "error", error: (await res.text()).slice(0, 500) } });
}

/** Envia e-mails agendados (lembretes) cujo horário já chegou. Chamado pela rota de cron. */
export async function processOutbox(): Promise<number> {
  const due = await db.emailOutbox.findMany({ where: { status: "pending", sendAfter: { lte: new Date() } }, take: 50 });
  for (const m of due) await deliver(m.id).catch(() => {});
  return due.length;
}
