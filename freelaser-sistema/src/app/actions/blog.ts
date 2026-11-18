"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";

const PAGE_SIZE = 9;

export async function loadPostsAction(page: number, tag?: string) {
  const p = z.number().int().min(0).max(500).parse(page);
  return db.post.findMany({
    where: { status: { not: "DRAFT" }, publishAt: { lte: new Date() }, ...(tag ? { tags: { has: tag } } : {}) },
    orderBy: [{ pinned: "desc" }, { publishAt: "desc" }],
    skip: p * PAGE_SIZE,
    take: PAGE_SIZE,
    select: { id: true, slug: true, title: true, caption: true, media: true, pinned: true, _count: { select: { likes: true, comments: { where: { status: "APPROVED" } } } } },
  });
}

export async function toggleLikeAction(postId: string): Promise<{ liked: boolean; count: number } | { error: string }> {
  const u = await getCurrentUser();
  if (!u) return { error: "Entre para curtir." };
  const key = { postId_userId: { postId, userId: u.id } };
  const had = await db.postLike.findUnique({ where: key });
  if (had) await db.postLike.delete({ where: key });
  else await db.postLike.create({ data: { postId, userId: u.id } });
  return { liked: !had, count: await db.postLike.count({ where: { postId } }) };
}

export async function addCommentAction(postId: string, text: string): Promise<{ ok: boolean; error?: string }> {
  const u = await getCurrentUser();
  if (!u) return { ok: false, error: "Entre para comentar." };
  const t = z.string().trim().min(2, "Comentário muito curto").max(600, "Máximo de 600 caracteres").safeParse(text);
  if (!t.success) return { ok: false, error: t.error.issues[0].message };
  if (!(await rateLimit(`comment:${u.id}`, 5, 600))) return { ok: false, error: "Calma! Tente comentar de novo em alguns minutos." };
  await db.comment.create({ data: { postId, userId: u.id, text: t.data } });
  return { ok: true };
}

export async function reportCommentAction(commentId: string): Promise<{ ok: boolean }> {
  const u = await getCurrentUser();
  if (!u) return { ok: false };
  await db.commentReport.upsert({ where: { commentId_userId: { commentId, userId: u.id } }, create: { commentId, userId: u.id }, update: {} });
  // 3 denúncias escondem o comentário até o admin revisar
  if ((await db.commentReport.count({ where: { commentId } })) >= 3) await db.comment.update({ where: { id: commentId }, data: { status: "PENDING" } });
  revalidatePath("/blog");
  return { ok: true };
}
