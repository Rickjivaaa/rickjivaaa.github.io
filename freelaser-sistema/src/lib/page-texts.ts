// Textos e imagens das páginas internas, do menu, do rodapé e das telas de login.
// Ficam na configuração "pages" (chaves planas) e são editados em
// Admin › Páginas e textos › Outras páginas. Os valores abaixo são o padrão:
// enquanto ninguém editar, o site mostra exatamente estes textos.
// Campos terminados em "_image" são imagens (vazio = sem imagem).

export type PageTextField = { key: string; label: string; value: string; long?: boolean };
export type PageTextGroup = { id: string; label: string; help?: string; fields: PageTextField[] };

const hero = (id: string, kicker: string, title: string, sub = ""): PageTextField[] => [
  { key: `${id}_kicker`, label: "Selo acima do título", value: kicker },
  { key: `${id}_title`, label: "Título", value: title },
  { key: `${id}_sub`, label: "Frase abaixo do título", value: sub, long: true },
  { key: `${id}_image`, label: "Imagem de fundo do topo (opcional)", value: "" },
];

export const PAGE_TEXT_GROUPS: PageTextGroup[] = [
  {
    id: "servicos",
    label: "Página Serviços",
    fields: [
      ...hero("servicos", "Serviços", "Liberdade do rosto aos pés", "Somos especialistas em tratamentos a laser, com as tecnologias mais eficazes do mercado para todos os tipos de pele e pelo."),
      { key: "servicos_mapKicker", label: "Mapa do corpo: selo", value: "Mapa do corpo" },
      { key: "servicos_mapTitle", label: "Mapa do corpo: título", value: "Onde fica cada área?" },
      { key: "servicos_mapSub", label: "Mapa do corpo: frase", value: "Escolha mulher ou homem, toque no nome da área e veja ela destacada no corpo.", long: true },
      { key: "servicos_listKicker", label: "Lista de serviços: selo", value: "Tratamentos" },
      { key: "servicos_listTitle", label: "Lista de serviços: título", value: "Nossos serviços" },
      { key: "servicos_evalBadge", label: "Etiqueta da avaliação grátis", value: "Sem custo e sem compromisso" },
      { key: "servicos_evalCta", label: "Botão da avaliação grátis", value: "Agendar avaliação grátis" },
      { key: "servicos_packCta", label: "Botão dos outros serviços", value: "Ver pacotes" },
      { key: "servicos_faqTitle", label: "Título das dúvidas frequentes", value: "Dúvidas frequentes" },
    ],
  },
  { id: "unidades", label: "Página Unidades", fields: hero("unidades", "Unidades", "Perto de você", "Escolha a unidade mais prática, veja o horário e agende em segundos.") },
  { id: "loja", label: "Página Loja", fields: hero("loja", "Loja exclusiva", "Free também em casa", "Cuidados pós-laser, pacotes de sessões com créditos na sua conta e vales-presente.") },
  { id: "blog", label: "Página Blog", fields: hero("blog", "Blog", "Free no feed", "Dicas, novidades e bastidores. Curta e comente com a sua conta.") },
  { id: "contato", label: "Página Fale conosco", fields: hero("contato", "Fale conosco", "Bora conversar?", "Preencha e a conversa já abre no WhatsApp com a sua mensagem pronta.") },
  {
    id: "agendar",
    label: "Agendamento (avaliação e sessões)",
    fields: [
      { key: "agendar_kicker", label: "Selo acima do título", value: "Agendamento" },
      { key: "agendar_evalTitle", label: "Título da avaliação grátis", value: "Avaliação grátis" },
      { key: "agendar_evalSub", label: "Frase da avaliação grátis", value: "Sem custo e sem compromisso: você vem até a clínica e recebe um plano para o seu tipo de pele e pelo.", long: true },
      { key: "agendar_packTitle", label: "Título do agendamento de sessões", value: "Agendar sessões" },
      { key: "agendar_packSub", label: "Frase do agendamento de sessões", value: "Escolha o pacote, a unidade e o melhor horário.", long: true },
      { key: "agendar_image", label: "Imagem de fundo do topo (opcional)", value: "" },
    ],
  },
  {
    id: "compra",
    label: "Carrinho e checkout",
    fields: [
      { key: "carrinho_kicker", label: "Carrinho: selo", value: "Loja" },
      { key: "carrinho_title", label: "Carrinho: título", value: "Seu carrinho" },
      { key: "checkout_kicker", label: "Checkout: selo", value: "Checkout" },
      { key: "checkout_title", label: "Checkout: título", value: "Quase lá!" },
    ],
  },
  {
    id: "home",
    label: "Selos das seções da página inicial",
    help: "Os títulos e textos das seções ficam em Páginas e textos › Página inicial. Aqui ficam só os selos pequenos acima deles.",
    fields: [
      { key: "home_servicosKicker", label: "Selo da seção Serviços", value: "Serviços" },
      { key: "home_mapaKicker", label: "Selo da seção Mapa do corpo", value: "Mapa do corpo" },
      { key: "home_unidadesKicker", label: "Selo da seção Unidades", value: "Unidades" },
      { key: "home_blogKicker", label: "Selo da seção Blog", value: "Blog" },
    ],
  },
  {
    id: "menu",
    label: "Menu do cabeçalho",
    fields: [
      { key: "nav_servicos", label: "Serviços", value: "Serviços" },
      { key: "nav_mapa", label: "Mapa do corpo", value: "Mapa do corpo" },
      { key: "nav_unidades", label: "Unidades", value: "Unidades" },
      { key: "nav_loja", label: "Loja", value: "Loja" },
      { key: "nav_blog", label: "Blog", value: "Blog" },
      { key: "nav_contato", label: "Fale conosco", value: "Fale conosco" },
    ],
  },
  {
    id: "rodape",
    label: "Rodapé",
    help: "Slogan, nome da empresa e contatos do rodapé ficam em Configurações gerais.",
    fields: [
      { key: "footer_unitsTitle", label: "Título da coluna de unidades", value: "Unidades" },
      { key: "footer_navTitle", label: "Título da coluna de links", value: "Navegue" },
      { key: "footer_nav_servicos", label: "Link: serviços", value: "Serviços e áreas" },
      { key: "footer_nav_agendar", label: "Link: agendar", value: "Agendar" },
      { key: "footer_nav_loja", label: "Link: loja", value: "Loja" },
      { key: "footer_nav_blog", label: "Link: blog", value: "Blog" },
      { key: "footer_nav_contato", label: "Link: fale conosco", value: "Fale conosco" },
      { key: "footer_nav_conta", label: "Link: área do cliente", value: "Área do cliente" },
      { key: "footer_supportTitle", label: "Título da coluna de atendimento", value: "Atendimento" },
      { key: "footer_legalTitle", label: "Título dos links legais", value: "Legal" },
      { key: "footer_legal_privacidade", label: "Link: privacidade", value: "Política de privacidade" },
      { key: "footer_legal_termos", label: "Link: termos", value: "Termos de uso" },
      { key: "footer_legal_trocas", label: "Link: trocas", value: "Trocas e devoluções" },
      { key: "footer_legal_promocoes", label: "Link: promoções", value: "Regulamento de promoções" },
    ],
  },
  {
    id: "login",
    label: "Telas de login e cadastro",
    help: "O logo dessas telas é o \"logo do rodapé\" de Aparência do site.",
    fields: [
      { key: "auth_slogan", label: "Frase grande da faixa colorida", value: "Escolha ser Free." },
      { key: "entrar_title", label: "Entrar: título", value: "Entrar" },
      { key: "entrar_sub", label: "Entrar: frase", value: "Que bom te ver de novo!" },
      { key: "entrar_shopTitle", label: "Entrar pela loja: título", value: "A loja é exclusiva" },
      { key: "entrar_shopSub", label: "Entrar pela loja: frase", value: "Entre ou crie sua conta grátis para ver os produtos, pacotes e preços.", long: true },
      { key: "entrar_shopAside", label: "Entrar pela loja: frase da faixa colorida", value: "Vantagens de ter conta" },
      { key: "entrar_benefits", label: "Vantagens listadas (uma por linha)", value: "Compre pacotes e agende com seus créditos\nAcompanhe pedidos e agendamentos\nGuarde seus cupons e prêmios\nOfertas exclusivas para clientes", long: true },
      { key: "cadastro_title", label: "Cadastro: título", value: "Criar conta" },
      { key: "cadastro_sub", label: "Cadastro: frase", value: "Leva menos de um minuto." },
      { key: "recuperar_title", label: "Recuperar senha: título", value: "Recuperar senha" },
      { key: "recuperar_sub", label: "Recuperar senha: frase", value: "Enviaremos um link para o seu e-mail." },
      { key: "redefinir_title", label: "Nova senha: título", value: "Nova senha" },
    ],
  },
];

export const PAGE_TEXT_KEYS = new Set(PAGE_TEXT_GROUPS.flatMap((g) => g.fields.map((f) => f.key)));

export const DEFAULT_PAGE_TEXTS: Record<string, string> = Object.fromEntries(PAGE_TEXT_GROUPS.flatMap((g) => g.fields.map((f) => [f.key, f.value])));

/** Lê um texto; se ficou vazio no painel, volta ao padrão (imagens podem ficar vazias). */
export function pageText(pages: Record<string, string> | undefined, key: string): string {
  const v = pages?.[key];
  if (key.endsWith("_image")) return v ?? "";
  return v && v.trim() ? v : (DEFAULT_PAGE_TEXTS[key] ?? "");
}
