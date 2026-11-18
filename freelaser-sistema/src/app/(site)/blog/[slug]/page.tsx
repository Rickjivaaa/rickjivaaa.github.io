import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { fmtDate } from "@/lib/format";
import { firstMedia, PostCard } from "@/components/shared";
import { CommentForm, LikeButton, ReportButton, ShareButtons } from "./interactions";

const visible = () => ({ status: { not: "DRAFT" as const }, publishAt: { lte: new Date() } });

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = await db.post.findFirst({ where: { slug: (await params).slug, ...visible() } });
  if (!p) return { title: "Post" };
  const m = firstMedia(p.media);
  return {
    title: p.title,
    description: p.caption.slice(0, 160),
    openGraph: { type: "article", title: p.title, description: p.caption.slice(0, 160), images: m?.type === "image" ? [m.url] : undefined, publishedTime: p.publishAt.toISOString() },
  };
}

export default async function PostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [p, user] = await Promise.all([
    db.post.findFirst({
      where: { slug, ...visible() },
      include: { _count: { select: { likes: true } }, comments: { where: { status: "APPROVED" }, orderBy: { createdAt: "asc" }, include: { user: { select: { name: true } } } } },
    }),
    getCurrentUser(),
  ]);
  if (!p) notFound();
  const liked = user ? !!(await db.postLike.findUnique({ where: { postId_userId: { postId: p.id, userId: user.id } } })) : false;
  const related = await db.post.findMany({
    where: { ...visible(), id: { not: p.id }, ...(p.tags.length ? { tags: { hasSome: p.tags } } : {}) },
    take: 3,
    orderBy: { publishAt: "desc" },
    include: { _count: { select: { likes: true, comments: { where: { status: "APPROVED" } } } } },
  });
  const media = (Array.isArray(p.media) ? p.media : []) as { type: string; url: string }[];
  const url = `${process.env.APP_URL}/blog/${p.slug}`;

  return (
    <article className="mx-auto max-w-5xl px-4 pt-28 pb-24 sm:px-6">
      <Link href="/blog" className="mb-6 inline-flex items-center gap-1 text-sm font-bold text-brand">
        <ArrowLeft className="size-4" /> Voltar ao feed
      </Link>
      <div className="grid gap-8 md:grid-cols-[1.1fr_1fr]">
        <div className="grid gap-3">
          {media.map((m, i) =>
            m.type === "video" ? (
              <video key={i} src={m.url} controls playsInline className="w-full rounded-[2rem] bg-black" />
            ) : (
              <div key={i} className="relative aspect-square overflow-hidden rounded-[2rem] bg-brand-soft">
                <Image src={m.url} alt={i === 0 ? p.title : ""} fill priority={i === 0} sizes="(min-width:768px) 55vw, 100vw" className="object-cover" />
              </div>
            ),
          )}
        </div>
        <div>
          <p className="text-sm text-muted">{fmtDate(p.publishAt, { dateStyle: "long" })}</p>
          <h1 className="mt-2 text-5xl sm:text-6xl">{p.title}</h1>
          <p className="mt-5 text-lg whitespace-pre-line">{p.caption}</p>
          {p.tags.length > 0 && (
            <p className="mt-4 flex flex-wrap gap-2">
              {p.tags.map((t) => (
                <Link key={t} href={`/blog?tag=${encodeURIComponent(t)}`} className="text-sm font-bold text-brand">#{t}</Link>
              ))}
            </p>
          )}
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <LikeButton postId={p.id} liked={liked} count={p._count.likes} loggedIn={!!user} />
          </div>
          <div className="mt-6">
            <ShareButtons url={url} title={p.title} />
          </div>

          <section className="mt-10" aria-labelledby="comentarios">
            <h2 id="comentarios" className="mb-4 text-3xl">Comentários ({p.comments.length})</h2>
            <ul className="mb-6 grid gap-3">
              {p.comments.map((c) => (
                <li key={c.id} className="rounded-2xl bg-white p-4 shadow-sm">
                  <p className="text-sm font-bold">{c.user.name.split(" ")[0]}</p>
                  <p className="text-sm">{c.text}</p>
                  {user && <div className="mt-1"><ReportButton commentId={c.id} /></div>}
                </li>
              ))}
            </ul>
            {user ? (
              <CommentForm postId={p.id} />
            ) : (
              <p className="text-sm">
                <Link href={`/entrar?next=/blog/${p.slug}`} className="font-bold text-brand underline">Entre</Link> para curtir e comentar.
              </p>
            )}
          </section>
        </div>
      </div>
      {related.length > 0 && (
        <section className="mt-20">
          <h2 className="mb-6 text-4xl">Posts relacionados</h2>
          <div className="grid gap-5 sm:grid-cols-3">
            {related.map((r) => <PostCard key={r.id} p={r} />)}
          </div>
        </section>
      )}
    </article>
  );
}
