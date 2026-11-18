"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Flag, Heart, Link2, Share2 } from "lucide-react";
import { addCommentAction, reportCommentAction, toggleLikeAction } from "@/app/actions/blog";
import { FacebookIcon, WhatsAppIcon } from "@/components/social-icons";

export function LikeButton({ postId, liked: initLiked, count: initCount, loggedIn }: { postId: string; liked: boolean; count: number; loggedIn: boolean }) {
  const [liked, setLiked] = useState(initLiked);
  const [count, setCount] = useState(initCount);
  const [pop, setPop] = useState(false);
  const [, start] = useTransition();
  if (!loggedIn)
    return (
      <Link href="/entrar?next=/blog" className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 font-bold shadow-sm">
        <Heart className="size-5" /> {count} · Entre para curtir
      </Link>
    );
  return (
    <button
      type="button"
      aria-pressed={liked}
      aria-label={liked ? "Descurtir" : "Curtir"}
      onClick={() => {
        setLiked(!liked);
        setCount((c) => c + (liked ? -1 : 1));
        if (!liked) {
          setPop(true);
          setTimeout(() => setPop(false), 400);
        }
        start(async () => {
          const r = await toggleLikeAction(postId);
          if ("count" in r) {
            setLiked(r.liked);
            setCount(r.count);
          }
        });
      }}
      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 font-bold shadow-sm transition ${liked ? "bg-brand text-white" : "bg-white"}`}
    >
      <Heart className={`size-5 transition-transform ${liked ? "fill-current" : ""} ${pop ? "scale-150" : ""}`} /> {count}
    </button>
  );
}

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm font-bold text-muted">Compartilhar:</span>
      <a href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`} target="_blank" rel="noopener noreferrer" aria-label="Compartilhar no WhatsApp" className="grid size-10 place-items-center rounded-full bg-[#25D366] text-white">
        <WhatsAppIcon className="size-5" />
      </a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer" aria-label="Compartilhar no Facebook" className="grid size-10 place-items-center rounded-full bg-[#1877F2] text-white">
        <FacebookIcon className="size-5" />
      </a>
      <button type="button" aria-label="Copiar link" onClick={() => (navigator.clipboard.writeText(url), setCopied(true))} className="grid size-10 place-items-center rounded-full bg-white shadow-sm">
        <Link2 className="size-5" />
      </button>
      <button type="button" aria-label="Mais opções" onClick={() => navigator.share?.({ title, url })} className="grid size-10 place-items-center rounded-full bg-white shadow-sm">
        <Share2 className="size-5" />
      </button>
      {copied && <span className="text-sm font-bold text-green-700">Link copiado!</span>}
    </div>
  );
}

export function CommentForm({ postId }: { postId: string }) {
  const [text, setText] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await addCommentAction(postId, text);
          setMsg(r.ok ? { ok: true, t: "Comentário enviado! Ele aparece depois da moderação." } : { ok: false, t: r.error ?? "Erro" });
          if (r.ok) setText("");
        });
      }}
      className="grid gap-3"
    >
      <label htmlFor="cmt" className="sr-only">Seu comentário</label>
      <textarea id="cmt" value={text} onChange={(e) => setText(e.target.value)} maxLength={600} rows={3} required className="input" placeholder="Escreva um comentário…" />
      <button className="btn btn-brand justify-self-end !py-2" disabled={pending}>Comentar</button>
      {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? "text-green-700" : "text-red-700"}`}>{msg.t}</p>}
    </form>
  );
}

export function ReportButton({ commentId }: { commentId: string }) {
  const [done, setDone] = useState(false);
  return done ? (
    <span className="text-xs text-muted">Denúncia enviada</span>
  ) : (
    <button
      type="button"
      onClick={async () => {
        if (!confirm("Denunciar este comentário para a moderação?")) return;
        await reportCommentAction(commentId);
        setDone(true);
      }}
      className="inline-flex items-center gap-1 text-xs text-muted hover:text-red-700"
    >
      <Flag className="size-3" /> Denunciar
    </button>
  );
}
