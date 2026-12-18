import "server-only";
import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { db } from "./db";
import { DEFAULT_PAGE_TEXTS, pageText } from "./page-texts";

// Valores padrão — tudo pode ser alterado no painel admin (Configurações/Aparência).
export const DEFAULT_SETTINGS = {
  brand: {
    primary: "#990099",
    accent: "#FF9011",
    bg: "#FBFBFD",
    text: "#1D1D1F",
    headingFont: "Oswald",
    bodyFont: "Manrope",
    logo: "/brand/logo.png",
    logoFooter: "/brand/logo-footer.png",
  },
  company: {
    name: "Freelaser Clínica de Depilação Definitiva",
    brand: "Freelaser Clinic®",
    slogan: "Escolha ser Free.",
    since: "2018",
    cnpj: "[PREENCHER]",
    city: "Salvador e Lauro de Freitas, BA",
  },
  contact: {
    whatsapp: "557130390007",
    whatsappLabel: "+55 71 3039-0007",
    whatsappMessage: "Olá! Vim pelo site e gostaria de agendar minha avaliação grátis.",
    sac: "(71) 99922-9912",
    email: "[PREENCHER]",
    instagram: "https://www.instagram.com/freelaserclinic/",
    instagramHandle: "@freelaserclinic",
    facebook: "https://www.facebook.com/freelaserclinic",
  },
  popup: {
    enabled: true,
    delaySeconds: 8,
    title: "Raspe e ganhe!",
    text: "Crie sua conta em segundos e raspe sua cartela. Todo mundo joga uma vez — o prêmio já fica salvo na sua conta.",
    image: "/img/promocoes.png",
  },
  game: {
    enabled: true,
    regulation:
      "[PREENCHER] Promoção válida para pessoas maiores de 18 anos, uma participação por CPF. Prêmios sujeitos à disponibilidade e às regras de cada cupom. A Freelaser pode encerrar a promoção a qualquer momento.",
  },
  shipping: {
    fixedCents: 0, // [PREENCHER] frete fixo quando não houver Melhor Envio
    freeAboveCents: 0, // 0 = sem frete grátis
    pickupEnabled: true,
  },
  booking: {
    cancelMinHours: 24,
  },
  seo: {
    title: "Freelaser Clinic — Depilação a laser em Salvador e Lauro de Freitas",
    description:
      "Escolha ser Free. Depilação definitiva a laser com Alexandrite, Diode, Nd:YAG e LED. Avaliação grátis nas unidades Shopping Bela Vista, Salvador Shopping e Estrada do Coco.",
    ogImage: "/img/banner-sobre.png",
  },
  // Conteúdo do aplicativo (editável no painel do site e no painel admin do app)
  app: {
    bannerEnabled: true,
    bannerTitle: "Sua liberdade começa aqui",
    bannerText: "Agende sua avaliação grátis em menos de um minuto.",
    bannerCta: "avaliacao", // avaliacao | agenda | loja | site
    notice: "", // aviso no topo do app (vazio = sem aviso)
    showShop: true,
    aftercare: [
      { title: "Sem sol e sem academia", when: "No dia da sessão" },
      { title: "Creme calmante à noite", when: "No dia da sessão" },
      { title: "Protetor solar FPS 50", when: "Dias 1 a 3" },
      { title: "Esfoliação suave", when: "Dia 7" },
    ],
  },
  // Free Cash (cashback só do app) e Jornada (pontos e níveis) — editáveis no painel admin do app
  rewards: {
    cashbackEnabled: true,
    cashbackName: "Free Cash",
    cashbackPercent: 5, // % do valor dos produtos (sem frete) que volta como Free Cash
    cashbackMaxUsePercent: 50, // quanto do pedido pode ser pago com Free Cash
    cashbackValidityDays: 180,
    journeyEnabled: true,
    pointsPerSession: 100, // sessão concluída na clínica
    pointsPerReferral: 300, // amiga indicada que fez a avaliação
    pointsPerAppOrder: 50, // compra paga pelo app
    // etapas da Jornada: ao alcançar os pontos, o prêmio vira Free Cash automaticamente
    steps: [
      { points: 100, title: "Primeiro passo", rewardCents: 1000 },
      { points: 400, title: "Pele em dia", rewardCents: 2000 },
      { points: 800, title: "Quase lá", rewardCents: 3000 },
      { points: 1500, title: "Free de verdade", rewardCents: 6000 },
    ],
  },
  // Textos e imagens das páginas internas, menu, rodapé e login (ver lib/page-texts.ts)
  pages: DEFAULT_PAGE_TEXTS,
  legal: {
    privacy: "",
    terms: "",
    returns: "",
    promo: "",
  },
};

export type Settings = typeof DEFAULT_SETTINGS;
export type SettingsKey = keyof Settings;

export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await db.setting.findMany();
  const out = structuredClone(DEFAULT_SETTINGS) as Record<string, Record<string, unknown>>;
  for (const r of rows) {
    if (r.key in out && r.value && typeof r.value === "object") out[r.key] = { ...out[r.key], ...(r.value as object) };
  }
  return out as unknown as Settings;
});

export async function saveSettings<K extends SettingsKey>(key: K, value: Partial<Settings[K]>): Promise<void> {
  const cur = await db.setting.findUnique({ where: { key } });
  const merged = { ...((cur?.value as object) ?? {}), ...value } as Prisma.InputJsonObject;
  await db.setting.upsert({ where: { key }, create: { key, value: merged }, update: { value: merged } });
}

/** Atalho para as páginas: const t = await getTexts(); t("servicos_title") */
export async function getTexts(): Promise<(key: string) => string> {
  const s = await getSettings();
  return (key: string) => pageText(s.pages, key);
}
