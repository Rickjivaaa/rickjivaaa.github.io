import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.APP_URL || "http://localhost:3000";
  const posts = await db.post.findMany({ where: { status: { not: "DRAFT" }, publishAt: { lte: new Date() } }, select: { slug: true, publishAt: true } });
  const pages = ["", "/servicos", "/unidades", "/agendar", "/blog", "/contato", "/legal/privacidade", "/legal/termos", "/legal/trocas", "/legal/promocoes"];
  return [
    ...pages.map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.publishAt, priority: 0.5 })),
  ];
}
