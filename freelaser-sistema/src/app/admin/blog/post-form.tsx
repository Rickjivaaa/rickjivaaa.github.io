import { savePost } from "../actions/ops";
import { AdminForm, Field, MediaListInput, PageTitle, Toggle } from "@/components/admin/ui";

type Post = { id: string; title: string; caption: string; media: unknown; tags: string[]; pinned: boolean; status: string; publishAt: Date };

/** Data/hora em Salvador no formato do campo datetime-local. */
const local = (d: Date) => new Date(d.getTime() - 3 * 3600e3).toISOString().slice(0, 16);

export function PostForm({ post }: { post: Post | null }) {
  return (
    <>
      <PageTitle title={post ? "Editar post" : "Novo post"} help="Fotos e vídeos curtos (MP4 até 60 MB). A primeira mídia é a capa no feed." />
      <AdminForm action={savePost.bind(null, post?.id ?? null)}>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <Field label="Título" wide><input name="title" defaultValue={post?.title} required className="input" /></Field>
          <Field label="Legenda" wide><textarea name="caption" defaultValue={post?.caption} rows={6} className="input" /></Field>
          <Field label="Hashtags" help="Separe por espaço ou vírgula. Ex.: dicas depilacao" wide><input name="tags" defaultValue={post?.tags.join(" ")} className="input" /></Field>
          <Field label="Situação">
            <select name="status" defaultValue={post?.status ?? "PUBLISHED"} className="input">
              <option value="PUBLISHED">Publicado</option>
              <option value="SCHEDULED">Agendado (publica na data abaixo)</option>
              <option value="DRAFT">Rascunho (não aparece)</option>
            </select>
          </Field>
          <Field label="Data de publicação"><input name="publishAt" type="datetime-local" defaultValue={local(post?.publishAt ?? new Date())} className="input" /></Field>
          <Toggle name="pinned" defaultChecked={post?.pinned} label="Fixar no topo do feed" />
        </section>
        <section className="card p-6">
          <h2 className="mb-3 text-2xl">Fotos e vídeos</h2>
          <MediaListInput name="media" accept="image/*,video/mp4,video/webm" defaultValue={Array.isArray(post?.media) ? (post!.media as { type: string; url: string }[]) : []} />
        </section>
      </AdminForm>
    </>
  );
}
