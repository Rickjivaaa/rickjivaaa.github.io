import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { PostForm } from "../post-form";

export default async function EditPost({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const post = await db.post.findUnique({ where: { id } });
  if (!post) notFound();
  return <PostForm post={post} />;
}
