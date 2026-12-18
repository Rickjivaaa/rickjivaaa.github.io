import type { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings, getTexts } from "@/lib/settings";
import { loadPostsAction } from "@/app/actions/blog";
import { PageHero } from "@/components/shared";
import { InstagramIcon } from "@/components/social-icons";
import { Feed } from "./feed";

export const metadata: Metadata = { title: "Blog", description: "Dicas, novidades e bastidores da Freelaser Clinic." };
export const dynamic = "force-dynamic";

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ tag?: string }> }) {
  const { tag } = await searchParams;
  const t = tag?.replace(/[^a-z0-9à-ú_-]/gi, "").slice(0, 40) || undefined;
  const [posts, s, tagRows] = await Promise.all([
    loadPostsAction(0, t),
    getSettings(),
    db.post.findMany({ where: { status: { not: "DRAFT" }, publishAt: { lte: new Date() } }, select: { tags: true } }),
  ]);
  const tx = await getTexts();
  const tags = [...new Set(tagRows.flatMap((r) => r.tags))].slice(0, 20);

  return (
    <>
      <PageHero kicker={tx("blog_kicker")} title={tx("blog_title")} sub={tx("blog_sub")} image={tx("blog_image") || undefined} />
      <section className="mx-auto max-w-7xl px-4 pb-28 sm:px-6">
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <Link href="/blog" className={`rounded-full px-4 py-2 text-sm font-bold ${!t ? "bg-brand text-white" : "bg-white"}`}>Tudo</Link>
          {tags.map((x) => (
            <Link key={x} href={`/blog?tag=${encodeURIComponent(x)}`} className={`rounded-full px-4 py-2 text-sm font-bold ${t === x ? "bg-brand text-white" : "bg-white hover:text-brand"}`}>
              #{x}
            </Link>
          ))}
          <a href={s.contact.instagram} target="_blank" rel="noopener noreferrer" className="ml-auto inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#f09433] via-[#dc2743] to-[#bc1888] px-4 py-2 text-sm font-bold text-white">
            <InstagramIcon className="size-4" /> Siga {s.contact.instagramHandle}
          </a>
        </div>
        {posts.length ? <Feed key={t ?? "all"} initial={posts} tag={t} /> : <p className="card p-8 text-center text-muted">Nenhuma publicação ainda.</p>}
      </section>
    </>
  );
}
