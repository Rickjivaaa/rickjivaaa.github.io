import { getSettings } from "@/lib/settings";
import { resetColors, saveAppearance } from "../actions/content";
import { AdminForm, ColorInput, Field, ImageInput, PageTitle } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/forms";

const HEADING_FONTS = ["Oswald", "Anton", "Bebas Neue", "Barlow Condensed", "League Gothic"];
const BODY_FONTS = ["Manrope", "Inter", "Poppins", "DM Sans", "Nunito Sans"];

export default async function AparenciaPage() {
  const { brand } = await getSettings();
  return (
    <>
      <PageTitle title="Aparência do site" help="Troque logo, cores e fontes. As mudanças aparecem no site inteiro assim que você salvar.">
        <ConfirmButton onConfirm={resetColors} confirmText="Voltar para as cores oficiais da Freelaser (#990099 e #FF9011)?" className="btn btn-ghost !py-2 text-sm text-brand">
          Restaurar cores oficiais
        </ConfirmButton>
      </PageTitle>
      <AdminForm action={saveAppearance}>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <h2 className="text-2xl sm:col-span-2">Cores</h2>
          <ColorInput name="primary" label="Cor da marca (violeta)" defaultValue={brand.primary} />
          <ColorInput name="accent" label="Cor de destaque / botões (laranja)" defaultValue={brand.accent} />
          <ColorInput name="bg" label="Fundo" defaultValue={brand.bg} />
          <ColorInput name="text" label="Texto" defaultValue={brand.text} />
          <p className="text-xs text-muted sm:col-span-2">Dica: o texto sobre o laranja é escuro para ficar legível. Evite cores muito claras para a marca.</p>
        </section>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <h2 className="text-2xl sm:col-span-2">Fontes</h2>
          <Field label="Títulos (condensada)">
            <select name="headingFont" defaultValue={brand.headingFont} className="input">
              {HEADING_FONTS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </Field>
          <Field label="Textos">
            <select name="bodyFont" defaultValue={brand.bodyFont} className="input">
              {BODY_FONTS.map((f) => <option key={f}>{f}</option>)}
            </select>
          </Field>
        </section>
        <section className="card grid gap-5 p-6 sm:grid-cols-2">
          <h2 className="text-2xl sm:col-span-2">Logos</h2>
          <ImageInput name="logo" label="Logo (topo do site)" defaultValue={brand.logo} />
          <ImageInput name="logoFooter" label="Logo para fundo escuro (rodapé)" defaultValue={brand.logoFooter} />
          <p className="text-xs text-muted sm:col-span-2">As imagens do topo da página inicial (banner) ficam em Páginas e textos → Abertura.</p>
        </section>
      </AdminForm>
    </>
  );
}
