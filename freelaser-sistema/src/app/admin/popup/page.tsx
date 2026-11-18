import Link from "next/link";
import { getSettings } from "@/lib/settings";
import { savePopup } from "../actions/content";
import { AdminForm, Field, ImageInput, PageTitle, Toggle } from "@/components/admin/ui";

export default async function PopupAdmin() {
  const { popup } = await getSettings();
  return (
    <>
      <PageTitle title="Pop-up de boas-vindas" help="Aparece uma única vez por navegador, depois do tempo que você escolher. O jogo e os prêmios ficam em Mini game e cupons." />
      <AdminForm action={savePopup}>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <div className="sm:col-span-2"><Toggle name="enabled" defaultChecked={popup.enabled} label="Pop-up ligado" /></div>
          <Field label="Segundos até aparecer" help="Ex.: 8 = aparece 8 segundos depois que a pessoa entra no site.">
            <input name="delaySeconds" type="number" min={0} max={120} defaultValue={popup.delaySeconds} className="input" />
          </Field>
          <div />
          <Field label="Título" wide><input name="title" defaultValue={popup.title} className="input" maxLength={60} /></Field>
          <Field label="Texto" wide><textarea name="text" defaultValue={popup.text} rows={3} className="input" maxLength={300} /></Field>
          <ImageInput name="image" label="Imagem (opcional)" defaultValue={popup.image} />
        </section>
      </AdminForm>
      <p className="mt-6 text-sm text-muted">Para rever o pop-up no seu navegador, abra o site numa janela anônima. <Link href="/admin/jogo" className="font-bold text-brand">Configurar prêmios →</Link></p>
    </>
  );
}
