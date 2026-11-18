"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { loadPostsAction } from "@/app/actions/blog";
import { PostCard } from "@/components/shared";

type Post = Awaited<ReturnType<typeof loadPostsAction>>[number];

export function Feed({ initial, tag }: { initial: Post[]; tag?: string }) {
  const [posts, setPosts] = useState(initial);
  const [page, setPage] = useState(1);
  const [done, setDone] = useState(initial.length < 9);
  const [pending, start] = useTransition();

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((p, i) => (
          <PostCard key={p.id} p={p} delay={(i % 3) * 80} />
        ))}
      </div>
      {!done && (
        <div className="mt-10 text-center">
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const more = await loadPostsAction(page, tag);
                setPosts((p) => [...p, ...more]);
                setPage((n) => n + 1);
                if (more.length < 9) setDone(true);
                // revela os cards novos
                requestAnimationFrame(() => document.querySelectorAll("[data-reveal]:not(.is-in)").forEach((el) => el.classList.add("is-in")));
              })
            }
            className="btn btn-brand"
          >
            {pending && <Loader2 className="size-4 animate-spin" />} Carregar mais
          </button>
        </div>
      )}
    </>
  );
}
