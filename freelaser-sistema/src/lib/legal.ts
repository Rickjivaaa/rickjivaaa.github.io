// Textos legais padrão. São MODELOS: revise com um advogado e edite no painel (Configurações → Textos legais).

export const LEGAL_PAGES = {
  privacidade: { key: "privacy", title: "Política de privacidade" },
  termos: { key: "terms", title: "Termos de uso" },
  trocas: { key: "returns", title: "Trocas e devoluções" },
  promocoes: { key: "promo", title: "Regulamento de promoções" },
} as const;

export type LegalSlug = keyof typeof LEGAL_PAGES;

export const LEGAL_DEFAULTS: Record<"privacy" | "terms" | "returns" | "promo", string> = {
  privacy: `## Quem somos
A Freelaser Clínica de Depilação Definitiva (Freelaser Clinic®), CNPJ [PREENCHER], é a controladora dos dados pessoais tratados neste site, nos termos da Lei 13.709/2018 (LGPD).

## Quais dados coletamos
- Cadastro: nome, e-mail, telefone, CPF, data de nascimento e gênero (opcional).
- Agendamentos: unidade, serviço, áreas e horários.
- Compras: endereço de entrega e dados do pedido. Os dados de cartão são processados diretamente pelo meio de pagamento e não ficam armazenados aqui.
- Navegação: cookies essenciais para manter você conectado e lembrar preferências.

## Para que usamos
- Prestar os serviços contratados, agendar sessões e entregar pedidos (execução de contrato).
- Garantir uma participação por pessoa em promoções (o CPF é guardado criptografado).
- Enviar comunicações de marketing, somente com o seu consentimento, que pode ser retirado a qualquer momento.

## Seus direitos
Você pode, na Área do Cliente, exportar seus dados, alterar preferências de comunicação e excluir sua conta. Para outras solicitações, fale com o encarregado de dados pelo e-mail [PREENCHER].

## Compartilhamento
Compartilhamos dados apenas com prestadores necessários à operação (pagamentos, frete, e-mail transacional e hospedagem), sob contrato e com segurança.

## Retenção
Mantemos os dados pelo tempo necessário às finalidades acima e às obrigações legais (por exemplo, fiscais).`,
  terms: `## Uso do site
Ao usar este site você concorda com estes termos. Os conteúdos têm caráter informativo e não substituem a avaliação presencial.

## Conta
Você é responsável pela veracidade dos dados e pela guarda da sua senha. Contas criadas com dados falsos podem ser canceladas.

## Agendamentos
Os horários estão sujeitos à confirmação. Cancelamentos e remarcações devem respeitar a antecedência mínima informada na Área do Cliente.

## Loja
Preços, estoque e condições podem mudar sem aviso até a confirmação do pagamento.

[PREENCHER: demais condições comerciais]`,
  returns: `## Direito de arrependimento
Compras feitas pela internet podem ser canceladas em até 7 dias após o recebimento (art. 49 do CDC), com devolução integral do valor.

## Produtos físicos
Para trocas, o produto deve estar sem uso e na embalagem original. Fale com o SAC para receber as instruções de envio.

## Pacotes de sessões e vale-presente
Pacotes não utilizados podem ser cancelados em até 7 dias da compra. Após o uso de sessões, o reembolso considera as sessões já realizadas. [PREENCHER: regras detalhadas]`,
  promo: `## Mini game "Raspe e ganhe"
- Participação gratuita, uma única vez por CPF.
- É preciso ter uma conta no site com dados verdadeiros.
- O prêmio é sorteado no servidor, conforme disponibilidade e probabilidades definidas pela Freelaser.
- Cupons têm validade e regras próprias, informadas na Área do Cliente.

[PREENCHER: período, abrangência e demais regras]`,
};

/** Converte o texto simples (## títulos, - listas, parágrafos) em blocos. */
export function parseLegal(text: string): { type: "h" | "p" | "ul"; content: string | string[] }[] {
  const out: { type: "h" | "p" | "ul"; content: string | string[] }[] = [];
  for (const block of text.split(/\n{2,}/)) {
    const lines = block.trim().split("\n");
    if (!lines[0]) continue;
    if (lines[0].startsWith("## ")) {
      out.push({ type: "h", content: lines[0].slice(3) });
      lines.shift();
    }
    if (!lines.length) continue;
    if (lines.every((l) => l.startsWith("- "))) out.push({ type: "ul", content: lines.map((l) => l.slice(2)) });
    else out.push({ type: "p", content: lines.join(" ") });
  }
  return out;
}
