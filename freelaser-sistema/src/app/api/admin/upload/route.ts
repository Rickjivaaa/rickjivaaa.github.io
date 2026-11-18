import { NextResponse } from "next/server";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { getCurrentUser } from "@/lib/auth";
import { randomToken } from "@/lib/crypto";
import { audit } from "@/lib/audit";

const TYPES: Record<string, { ext: string; max: number }> = {
  "image/jpeg": { ext: "jpg", max: 8e6 },
  "image/png": { ext: "png", max: 8e6 },
  "image/webp": { ext: "webp", max: 8e6 },
  "image/gif": { ext: "gif", max: 8e6 },
  "video/mp4": { ext: "mp4", max: 60e6 },
  "video/webm": { ext: "webm", max: 60e6 },
};

// Upload de imagens/vídeos do painel. Produção: Vercel Blob (BLOB_READ_WRITE_TOKEN). Desenvolvimento: public/uploads.
export async function POST(req: Request) {
  const u = await getCurrentUser();
  if (!u || u.role !== "ADMIN") return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
  const origin = req.headers.get("origin");
  if (origin && process.env.APP_URL && new URL(origin).host !== new URL(process.env.APP_URL).host && new URL(origin).host !== new URL(req.url).host) {
    return NextResponse.json({ error: "Origem inválida" }, { status: 403 });
  }
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Arquivo ausente" }, { status: 400 });
  const t = TYPES[file.type];
  if (!t) return NextResponse.json({ error: "Formato não aceito. Use JPG, PNG, WEBP, GIF, MP4 ou WEBM." }, { status: 400 });
  if (file.size > t.max) return NextResponse.json({ error: `Arquivo grande demais (máx. ${t.max / 1e6} MB).` }, { status: 400 });

  const name = `${Date.now()}-${randomToken(6)}.${t.ext}`;
  let url: string;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    url = (await put(`uploads/${name}`, file, { access: "public", contentType: file.type })).url;
  } else {
    const dir = join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(join(dir, name), Buffer.from(await file.arrayBuffer()));
    url = `/uploads/${name}`;
  }
  await audit(u.id, "upload", "arquivo", null, { url, type: file.type, size: file.size });
  return NextResponse.json({ url, type: file.type.startsWith("video") ? "video" : "image" });
}
