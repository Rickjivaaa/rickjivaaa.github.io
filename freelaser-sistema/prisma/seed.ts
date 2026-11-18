// Dados iniciais (conteúdo extraído dos sites atuais da Freelaser).
// Itens marcados [PREENCHER] devem ser completados pelo dono no painel admin.
import { PrismaClient, type AreaGroup, type Gender } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();

const H = (open: string, close: string) => ({ open, close, closed: false });
const CLOSED = { open: "00:00", close: "00:00", closed: true };

const UNITS = [
  {
    slug: "shopping-bela-vista",
    name: "Shopping Bela Vista",
    address: "Al. Euvaldo Luz, 92, Piso L2, Loja L 31.2, Horto Bela Vista",
    city: "Salvador",
    mapUrl: "https://goo.gl/maps/fVngv9BEb95Nbe61A",
    image: "/img/unidade-1.png",
    // seg–sáb 09h–22h
    hours: [CLOSED, H("09:00", "22:00"), H("09:00", "22:00"), H("09:00", "22:00"), H("09:00", "22:00"), H("09:00", "22:00"), H("09:00", "22:00")],
  },
  {
    slug: "salvador-shopping",
    name: "Salvador Shopping",
    address: "Av. Tancredo Neves, Loja 5022 G2 (ao lado da Smart Fit)",
    city: "Salvador",
    mapUrl: "https://goo.gl/maps/PzZs5ZfddUsg1fEc8",
    image: "/img/unidade-2.png",
    // seg–sáb 07h–22h, dom 13h–21h
    hours: [H("13:00", "21:00"), H("07:00", "22:00"), H("07:00", "22:00"), H("07:00", "22:00"), H("07:00", "22:00"), H("07:00", "22:00"), H("07:00", "22:00")],
  },
  {
    slug: "shopping-estrada-do-coco",
    name: "Shopping Estrada do Coco",
    address: "Av. Santos Dumont, Estrada do Coco, 6216, Loja 101",
    city: "Lauro de Freitas",
    cep: "42701-260",
    mapUrl: "https://maps.app.goo.gl/vD1GjPCethQHgjrZ7",
    image: "/img/unidade-3.png",
    // seg–sáb 09h–20h
    hours: [CLOSED, H("09:00", "20:00"), H("09:00", "20:00"), H("09:00", "20:00"), H("09:00", "20:00"), H("09:00", "20:00"), H("09:00", "20:00")],
  },
];

const SERVICES = [
  {
    slug: "avaliacao-gratis",
    name: "Avaliação grátis",
    summary: "Sem custo e sem compromisso. Conheça a clínica e receba um plano para o seu tipo de pele e pelo.",
    description: "Sua liberdade começa com uma avaliação grátis. Nossa equipe analisa seu tipo de pele e de pelo e indica a melhor tecnologia e o número de sessões — sem custo e sem compromisso.",
    image: "/img/avaliacao.png",
    durationMin: 30,
    isFreeEvaluation: true,
  },
  {
    slug: "depilacao-feminina",
    name: "Depilação feminina",
    summary: "Liberdade de verdade: sem lâmina, sem cera, sem foliculite.",
    description: "Para muitas mulheres, a depilação é um momento de cuidar de si mesma. Com as tecnologias mais eficazes do mercado, tratamos todas as áreas do corpo com conforto e segurança. [PREENCHER: texto complementar]",
    image: "/img/feminina.png",
    durationMin: 30,
    usesBodyAreas: true,
    gender: "FEMALE" as Gender,
  },
  {
    slug: "depilacao-masculina",
    name: "Depilação masculina",
    summary: "No mundo atual não temos espaço para os tabus do passado.",
    description: "Depilação a laser pensada para a pele e o pelo masculinos: barba, costas, peito, abdômen e muito mais. [PREENCHER: texto complementar]",
    image: "/img/masculina.png",
    durationMin: 30,
    usesBodyAreas: true,
    gender: "MALE" as Gender,
  },
  {
    slug: "estetica-facial",
    name: "Estética facial",
    summary: "A região da face é delicada e é o nosso cartão de visitas.",
    description: "Essa região da face, que é tão delicada e é nosso cartão de visitas, requer atenção especial sempre. [PREENCHER: procedimentos faciais oferecidos]",
    image: "/img/facial.png",
    durationMin: 45,
  },
  {
    slug: "estetica-corporal",
    name: "Estética corporal",
    summary: "Estética, cuidado e bem-estar — inclui tratamento de gordura localizada.",
    description: "Acreditamos que estética, cuidado e bem-estar são essenciais para manter a nossa autoestima e, principalmente, a nossa saúde mental e corporal. Inclui tratamento de gordura localizada. [PREENCHER: procedimentos corporais oferecidos]",
    image: "/img/corporal.jpeg",
    durationMin: 60,
  },
];

type AreaSeed = { slug: string; name: string; group: AreaGroup; regions: string[]; gender?: Gender; description: string };
const L = (r: string) => [`${r}-l`, `${r}-r`];

const AREAS: AreaSeed[] = [
  { slug: "rosto", name: "Rosto", group: "ROSTO", regions: ["f-face"], description: "Buço, queixo, costeletas e laterais do rosto." },
  { slug: "frente", name: "Frente", group: "TRONCO", regions: ["f-chest", "f-abdomen"], description: "Parte da frente do tronco: peito e abdômen." },
  { slug: "costas", name: "Costas", group: "TRONCO", regions: ["b-back"], description: "Costas inteiras, dos ombros à lombar." },
  { slug: "abdomen", name: "Abdômen", group: "TRONCO", regions: ["f-abdomen"], description: "Região da barriga, abaixo do peito até a linha da cintura." },
  { slug: "linha-alba", name: "Linha alba", group: "TRONCO", regions: ["f-linha-alba"], description: "Linha vertical de pelos no centro do abdômen." },
  { slug: "seios", name: "Seios", group: "TRONCO", gender: "FEMALE", regions: L("f-breast"), description: "Pelos na região dos seios." },
  { slug: "areolas", name: "Aréolas", group: "TRONCO", gender: "FEMALE", regions: L("f-areola"), description: "Pelos ao redor das aréolas." },
  { slug: "intermamas", name: "Intermamas", group: "TRONCO", gender: "FEMALE", regions: ["f-intermamas"], description: "Região entre os seios." },
  { slug: "axilas", name: "Axilas", group: "BRACOS", regions: L("f-armpit"), description: "As duas axilas." },
  { slug: "braco-completo", name: "Braço completo", group: "BRACOS", regions: [...L("f-upperarm"), ...L("f-forearm"), ...L("b-upperarm"), ...L("b-forearm")], description: "Do ombro ao punho, frente e trás." },
  { slug: "meio-braco", name: "Meio braço", group: "BRACOS", regions: [...L("f-upperarm"), ...L("b-upperarm")], description: "Parte superior do braço, do ombro ao cotovelo." },
  { slug: "antebraco", name: "Antebraço", group: "BRACOS", regions: [...L("f-forearm"), ...L("b-forearm")], description: "Do cotovelo ao punho." },
  { slug: "maos-e-dedos", name: "Mãos e dedos", group: "BRACOS", regions: L("f-hand"), description: "Dorso das mãos e dedos." },
  { slug: "anterior-da-coxa", name: "Anterior da coxa", group: "PERNAS", regions: L("f-thigh"), description: "Parte da frente das coxas." },
  { slug: "coxa-completa", name: "Coxa completa", group: "PERNAS", regions: [...L("f-thigh"), ...L("b-thigh")], description: "Coxas inteiras, frente e trás." },
  { slug: "joelhos", name: "Joelhos", group: "PERNAS", regions: L("f-knee"), description: "Os dois joelhos." },
  { slug: "meia-perna", name: "Meia-perna", group: "PERNAS", regions: [...L("f-shin"), ...L("b-calf")], description: "Do joelho ao tornozelo." },
  { slug: "pernas-inteiras", name: "Pernas inteiras", group: "PERNAS", regions: [...L("f-thigh"), ...L("f-knee"), ...L("f-shin"), ...L("b-thigh"), ...L("b-knee"), ...L("b-calf")], description: "Da virilha ao tornozelo, frente e trás." },
  { slug: "pes-e-dedos", name: "Pés e dedos", group: "PERNAS", regions: L("f-foot"), description: "Peito dos pés e dedos." },
  { slug: "virilha-biquini", name: "Virilha biquíni", group: "INTIMAS", regions: L("f-bikini"), description: "Contorno da roupa íntima (linha do biquíni/sunga)." },
  { slug: "virilha-completa", name: "Virilha completa", group: "INTIMAS", regions: [...L("f-bikini"), "f-groin"], description: "Virilha inteira, incluindo a parte de cima." },
  { slug: "virilha-intima", name: "Virilha íntima", group: "INTIMAS", regions: ["f-groin", "f-intimate"], description: "Região íntima completa." },
];

const FAQ = [
  ["O laser funciona em pelos brancos?", "Não. O laser não atua em pelos brancos, porque a luz precisa do pigmento do pelo para agir."],
  ["Posso fazer laser nas sobrancelhas?", "Não. A depilação a laser não é feita nas sobrancelhas."],
  ["Posso fazer a sessão menstruada?", "Pode, sim. É possível fazer a sessão durante a menstruação usando absorvente interno ou coletor."],
  ["Os pelos voltam depois do tratamento?", "Os pelos tratados não voltam. Porém, novos folículos podem surgir ao longo da vida por fatores hormonais."],
  ["Quais tecnologias vocês usam?", "Trabalhamos com Alexandrite, Diode, Nd:YAG e LED — tecnologias eficazes para todos os tipos de pele e pelo."],
  ["A avaliação é paga?", "Não. A avaliação é grátis, sem custo e sem compromisso."],
];

const HOME_SECTIONS = [
  { key: "hero", label: "Abertura (túnel de fotos)", data: { title: "Escolha ser free.", subtitle: "Tudo em laser, pra você.", kicker: "Role para entrar", city: "Salvador · 3 unidades desde 2018", endTitle: "Quatro jeitos de ser free.", ctaLabel: "Agendar avaliação grátis", ctaHref: "/avaliacao", caseCta: "Conhecer →", gallery: Array.from({ length: 21 }, (_, i) => ({ type: "image", url: `/tunel/t${String(i + 1).padStart(2, "0")}.webp` })) } },
  { key: "manifesto", label: "Manifesto (com notas na margem)", data: { kicker: "A Freelaser", text: "Somos especialistas em laser em [Salvador], desde 2018. [Cuidamos] de {1:pessoas} de todos os tons de pele[:] rosto, {2:axila}, perna, costas, barba.", image1: "/tunel/t05.webp", image2: "/tunel/t16.webp", items: [{ title: "desde 2018", text: "" }, { title: "3 unidades em shoppings", text: "" }, { title: "avaliação sempre grátis", text: "" }], rodape: "Para todos os tipos de pele e pelo. Exceto pelos brancos: o laser precisa da melanina na raiz." } },
  { key: "metodo", label: "Como funciona (tira de fotos)", data: { title: "Como funciona por aqui", items: [{ title: "Avaliação", text: "Grátis: antes de tudo, conhecemos a sua pele e o seu pelo." }, { title: "Plano", text: "As suas áreas, no seu tempo e no seu bolso." }, { title: "Sessões", text: "Rápidas, com cuidado no pré e no pós." }, { title: "Liberdade", text: "O pelo atingido não volta. A lâmina fica na gaveta." }], image1: "/tunel/metodo-avaliacao.webp", image2: "/tunel/metodo-sessao.webp", image3: "/tunel/metodo-livre.webp" } },
  { key: "tecnologias", label: "Tecnologias", data: { title: "Tecnologia de ponta", items: ["Alexandrite", "Diode", "Nd:YAG", "LED"] } },
  { key: "servicos", label: "Serviços", data: { title: "O que fazemos", subtitle: "Do rosto aos pés, para todos os tipos de pele." } },
  { key: "indice", label: "Índice de áreas (lista com foto)", data: { title: "Todas as áreas", subtitle: "avaliação grátis em qualquer unidade", ctaHref: "/agendar" } },
  { key: "somos", label: "Somos 100% você", data: { title: "Somos 100% você", items: [{ title: "Equipe qualificada", text: "Profissionais treinados para cuidar de você em cada sessão." }, { title: "Tecnologias avançadas", text: "Alexandrite, Diode, Nd:YAG e LED para todos os tipos de pele e pelo." }, { title: "Preços acessíveis", text: "Planos que cabem no seu bolso. [PREENCHER: condições de pagamento]" }] } },
  { key: "mapa", label: "Mapa do corpo (resumo)", data: { title: "Onde você quer ser free?", subtitle: "Toque numa área e veja onde ela fica.", ctaLabel: "Explorar o mapa do corpo" } },
  { key: "avaliacao", label: "Chamada avaliação grátis", data: { title: "Sua liberdade começa com uma avaliação grátis.", text: "Sem custo e sem compromisso. Escolha a unidade e o horário em menos de um minuto.", ctaLabel: "Quero minha avaliação", image: "/img/avaliacao.png" } },
  { key: "depoimentos", label: "Depoimentos", data: { title: "Quem é free, conta" } },
  { key: "unidades", label: "Unidades", data: { title: "3 unidades em Salvador e Lauro de Freitas" } },
  { key: "blog", label: "Últimas do blog", data: { title: "Free no feed" } },
  { key: "faq", label: "Perguntas frequentes", data: { title: "Perguntas frequentes" } },
  { key: "contato", label: "Fale conosco", data: { title: "Bora conversar?", text: "Tire dúvidas e agende pelo WhatsApp. A gente responde rapidinho." } },
];

const PRIZES = [
  { name: "10% OFF na loja", type: "PERCENT" as const, value: 10, codePrefix: "FREE10", description: "10% de desconto em qualquer compra na loja.", weight: 40 },
  { name: "R$ 20 OFF", type: "FIXED" as const, value: 2000, codePrefix: "FREE20", description: "R$ 20 de desconto em compras acima de R$ 100.", minOrderCents: 10000, weight: 25 },
  { name: "Sessão grátis", type: "FREE_SESSION" as const, value: 1, codePrefix: "SESSAO", description: "Uma sessão grátis em área pequena (axilas). [PREENCHER: confirmar regras]", rules: "Válido para axilas.", quantity: 20, weight: 5 },
  { name: "Brinde surpresa", type: "GIFT" as const, value: 0, codePrefix: "BRINDE", description: "Retire um brinde em qualquer unidade. [PREENCHER: qual brinde]", quantity: 50, weight: 10 },
  { name: "Não foi dessa vez", type: "NOTHING" as const, value: 0, codePrefix: "", description: "Que pena! Mas fique de olho nas promoções exclusivas.", weight: 20 },
];

async function main() {
  // Admin de demonstração (troque a senha no primeiro acesso!)
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@freelaser.local";
  const adminPass = process.env.SEED_ADMIN_PASSWORD || "TroqueEstaSenha!2026";
  await db.user.upsert({
    where: { email: adminEmail },
    create: { email: adminEmail, name: "Admin Freelaser", passwordHash: await bcrypt.hash(adminPass, 12), role: "ADMIN", termsAcceptedAt: new Date() },
    update: {},
  });

  // Cliente de demonstração para testar loja/agendamento (sem CPF, para poder testar o mini game com um CPF de teste)
  const demoEmail = "cliente@freelaser.local";
  const demoPass = process.env.SEED_CUSTOMER_PASSWORD || "ClienteTeste!2026";
  await db.user.upsert({
    where: { email: demoEmail },
    create: { email: demoEmail, name: "Cliente Demonstração", phone: "71900000000", passwordHash: await bcrypt.hash(demoPass, 12), termsAcceptedAt: new Date() },
    update: {},
  });

  for (const [i, u] of UNITS.entries()) {
    const { hours, ...data } = u;
    const unit = await db.unit.upsert({ where: { slug: u.slug }, create: { ...data, order: i, capacity: 2 }, update: {} });
    for (const [weekday, h] of hours.entries()) {
      await db.unitHours.upsert({ where: { unitId_weekday: { unitId: unit.id, weekday } }, create: { unitId: unit.id, weekday, ...h }, update: {} });
    }
  }

  for (const [i, s] of SERVICES.entries()) {
    await db.service.upsert({ where: { slug: s.slug }, create: { ...s, order: i }, update: {} });
  }

  for (const [i, a] of AREAS.entries()) {
    const { regions, ...rest } = a;
    await db.bodyArea.upsert({ where: { slug: a.slug }, create: { ...rest, svgRegions: regions, gender: a.gender ?? "BOTH", order: i }, update: {} });
  }

  if ((await db.faq.count()) === 0) {
    await db.faq.createMany({ data: FAQ.map(([question, answer], order) => ({ question, answer, order })) });
  }

  for (const [order, s] of HOME_SECTIONS.entries()) {
    await db.homeSection.upsert({ where: { key: s.key }, create: { ...s, order, visible: !["depoimentos", "mapa"].includes(s.key) }, update: {} });
  }

  if ((await db.prize.count()) === 0) {
    await db.prize.createMany({ data: PRIZES.map((p, order) => ({ ...p, order })) });
  }

  // Loja: categorias e produtos DE EXEMPLO (preço simbólico de R$ 1,00 — edite no admin)
  const cats = [
    ["pacotes", "Pacotes de sessões"],
    ["estetica", "Estética"],
    ["cuidados-pos-laser", "Cuidados pós-laser"],
    ["vale-presente", "Vale-presente"],
  ];
  for (const [i, [slug, name]] of cats.entries()) await db.category.upsert({ where: { slug }, create: { slug, name, order: i }, update: { order: i } });
  const catId = async (slug: string) => (await db.category.findUniqueOrThrow({ where: { slug } })).id;

  const products = [
    { slug: "exemplo-creme-pos-laser", name: "[EXEMPLO] Creme calmante pós-laser", type: "PHYSICAL" as const, description: "Produto de exemplo para testar a loja. [PREENCHER: nome, descrição, fotos e preço reais]", priceCents: 100, stock: 20, images: ["/img/corporal.jpeg"], categoryId: await catId("cuidados-pos-laser"), featured: true },
    { slug: "exemplo-protetor-solar", name: "[EXEMPLO] Protetor solar FPS 50", type: "PHYSICAL" as const, description: "Produto de exemplo. [PREENCHER]", priceCents: 100, stock: 0, images: ["/img/facial.png"], categoryId: await catId("cuidados-pos-laser") },
    { slug: "exemplo-pacote-axilas", name: "[EXEMPLO] Pacote 5 sessões — Axilas", type: "PACKAGE" as const, description: "Pacote de exemplo: gera 5 créditos de sessão na sua conta para agendar quando quiser. [PREENCHER: preço e condições reais]", priceCents: 100, stock: 999, images: ["/img/feminina.png"], categoryId: await catId("pacotes"), sessions: 5, bodyAreaSlug: "axilas", featured: true },
    { slug: "exemplo-pacote-estetica-facial", name: "[EXEMPLO] Pacote 4 sessões — Estética facial", type: "PACKAGE" as const, description: "Pacote de exemplo: gera 4 créditos de estética facial na sua conta. [PREENCHER: procedimentos, preço e condições reais]", priceCents: 100, stock: 999, images: ["/img/facial.png"], categoryId: await catId("estetica"), sessions: 4, serviceSlug: "estetica-facial" },
    { slug: "exemplo-pacote-estetica-corporal", name: "[EXEMPLO] Pacote 4 sessões — Estética corporal", type: "PACKAGE" as const, description: "Pacote de exemplo: gera 4 créditos de estética corporal na sua conta. [PREENCHER: procedimentos, preço e condições reais]", priceCents: 100, stock: 999, images: ["/img/corporal.jpeg"], categoryId: await catId("estetica"), sessions: 4, serviceSlug: "estetica-corporal" },
    { slug: "exemplo-vale-presente", name: "[EXEMPLO] Vale-presente Freelaser", type: "GIFT_CARD" as const, description: "Presenteie alguém com liberdade. [PREENCHER: regras do vale-presente]", priceCents: 100, stock: 999, images: ["/img/promocoes.png"], categoryId: await catId("vale-presente") },
  ];
  for (const p of products) {
    const prod = await db.product.upsert({ where: { slug: p.slug }, create: p, update: {} });
    if (p.slug === "exemplo-creme-pos-laser" && (await db.productVariant.count({ where: { productId: prod.id } })) === 0) {
      await db.productVariant.createMany({ data: [{ productId: prod.id, name: "50 ml", stock: 12 }, { productId: prod.id, name: "120 ml", stock: 8, priceCents: 150 }] });
    }
  }
  const pacote = await db.product.findUnique({ where: { slug: "exemplo-pacote-axilas" } });
  if (pacote) await db.bodyArea.update({ where: { slug: "axilas" }, data: { productId: pacote.id } });

  // Posts iniciais (conteúdo factual dos sites atuais)
  const posts = [
    { slug: "conheca-nossas-tecnologias", title: "Alexandrite, Diode, Nd:YAG e LED", caption: "Sabia que cada tipo de pele e pelo pede uma tecnologia diferente? Por isso trabalhamos com Alexandrite, Diode, Nd:YAG e LED — as mais eficazes do mercado. Na sua avaliação grátis, a gente indica a ideal pra você. #tecnologia #depilacaoalaser", media: [{ type: "image", url: "/img/banner-sobre.png" }], tags: ["tecnologia", "depilacaoalaser"], pinned: true },
    { slug: "laser-menstruada-pode", title: "Menstruada pode fazer laser?", caption: "Pode, sim! Você pode fazer sua sessão durante a menstruação usando absorvente interno ou coletor. Sem desculpas pra adiar sua liberdade. #duvidas #escolhasefree", media: [{ type: "image", url: "/img/feminina.png" }], tags: ["duvidas", "escolhasefree"] },
    { slug: "sem-tabus", title: "Sem tabus", caption: "No mundo atual não temos espaço para os tabus do passado, certo? Depilação a laser é pra todo mundo. #masculino #semtabus", media: [{ type: "image", url: "/img/masculina.png" }], tags: ["masculino", "semtabus"] },
  ];
  for (const p of posts) await db.post.upsert({ where: { slug: p.slug }, create: { ...p, status: "PUBLISHED" }, update: {} });

  console.log(`Seed concluído. Admin: ${adminEmail} / ${process.env.SEED_ADMIN_PASSWORD ? "(senha do .env)" : adminPass} · Cliente demo: ${demoEmail}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
