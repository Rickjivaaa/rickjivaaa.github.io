import { getSettings } from "@/lib/settings";
import { centsToInput } from "@/lib/admin";
import { LEGAL_DEFAULTS } from "@/lib/legal";
import { saveGeneral, saveLegal } from "../actions/content";
import { AdminForm, Field, ImageInput, PageTitle, Toggle } from "@/components/admin/ui";

export default async function ConfigPage() {
  const s = await getSettings();
  return (
    <>
      <PageTitle title="Configurações gerais" help="Contatos, dados da empresa, SEO, regras de agendamento e frete." />
      <AdminForm action={saveGeneral}>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <h2 className="text-2xl sm:col-span-2">WhatsApp e redes sociais</h2>
          <Field label="WhatsApp (só números, com 55 e DDD)" help="Usado nos botões e no formulário de contato."><input name="whatsapp" defaultValue={s.contact.whatsapp} className="input" /></Field>
          <Field label="WhatsApp como aparece no site"><input name="whatsappLabel" defaultValue={s.contact.whatsappLabel} className="input" /></Field>
          <Field label="Mensagem padrão do WhatsApp" wide><textarea name="whatsappMessage" defaultValue={s.contact.whatsappMessage} rows={2} className="input" /></Field>
          <Field label="SAC"><input name="sac" defaultValue={s.contact.sac} className="input" /></Field>
          <Field label="E-mail de contato"><input name="email" defaultValue={s.contact.email} className="input" /></Field>
          <Field label="Link do Instagram"><input name="instagram" defaultValue={s.contact.instagram} className="input" /></Field>
          <Field label="@ do Instagram"><input name="instagramHandle" defaultValue={s.contact.instagramHandle} className="input" /></Field>
          <Field label="Link do Facebook" wide><input name="facebook" defaultValue={s.contact.facebook} className="input" /></Field>
        </section>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <h2 className="text-2xl sm:col-span-2">Empresa</h2>
          <Field label="Razão/nome completo" wide><input name="companyName" defaultValue={s.company.name} className="input" /></Field>
          <Field label="Marca"><input name="companyBrand" defaultValue={s.company.brand} className="input" /></Field>
          <Field label="Slogan"><input name="slogan" defaultValue={s.company.slogan} className="input" /></Field>
          <Field label="Desde (ano)"><input name="since" defaultValue={s.company.since} className="input" /></Field>
          <Field label="CNPJ"><input name="cnpj" defaultValue={s.company.cnpj} className="input" /></Field>
          <Field label="Cidades atendidas" wide><input name="city" defaultValue={s.company.city} className="input" /></Field>
        </section>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <h2 className="text-2xl sm:col-span-2">SEO (Google)</h2>
          <Field label="Título do site" wide><input name="seoTitle" defaultValue={s.seo.title} maxLength={70} className="input" /></Field>
          <Field label="Descrição" wide help="Até ~160 caracteres. Aparece no Google."><textarea name="seoDescription" defaultValue={s.seo.description} maxLength={200} rows={2} className="input" /></Field>
          <ImageInput name="ogImage" label="Imagem de compartilhamento" defaultValue={s.seo.ogImage} />
        </section>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <h2 className="text-2xl sm:col-span-2">Agendamento e frete</h2>
          <Field label="Antecedência mínima para cancelar/remarcar (horas)"><input name="cancelMinHours" type="number" min={0} defaultValue={s.booking.cancelMinHours} className="input" /></Field>
          <div className="self-end"><Toggle name="pickupEnabled" defaultChecked={s.shipping.pickupEnabled} label="Permitir retirada grátis nas unidades" /></div>
          <Field label="Frete fixo (R$)" help="Usado quando o Melhor Envio não estiver configurado. Vazio ou 0 = desativado."><input name="fixedShipping" defaultValue={centsToInput(s.shipping.fixedCents || null)} placeholder="[PREENCHER]" className="input" /></Field>
          <Field label="Frete grátis acima de (R$)" help="0 = sem frete grátis."><input name="freeAbove" defaultValue={centsToInput(s.shipping.freeAboveCents || null)} className="input" /></Field>
        </section>
      </AdminForm>

      <h2 className="mt-12 mb-4 text-4xl">Textos legais</h2>
      <p className="mb-4 text-sm text-muted">Use “## ” no começo da linha para títulos e “- ” para listas. Deixe em branco para usar o modelo padrão. Revise com um advogado.</p>
      <AdminForm action={saveLegal}>
        <section className="card grid gap-5 p-6">
          {(["privacy", "terms", "returns", "promo"] as const).map((k) => (
            <Field key={k} label={{ privacy: "Política de privacidade", terms: "Termos de uso", returns: "Trocas e devoluções", promo: "Regulamento de promoções" }[k]}>
              <textarea name={k} defaultValue={s.legal[k]} placeholder={LEGAL_DEFAULTS[k]} rows={8} className="input font-mono text-sm" />
            </Field>
          ))}
        </section>
      </AdminForm>
    </>
  );
}
