export type AppConfig = {
  bannerEnabled: boolean;
  bannerTitle: string;
  bannerText: string;
  bannerCta: "avaliacao" | "agenda" | "loja" | "site";
  notice: string;
  showShop: boolean;
  aftercare: { title: string; when: string }[];
};

export type Gender = "FEMALE" | "MALE";

export type BookOption = {
  key: string;
  kind: "eval" | "credit" | "reschedule";
  label: string;
  sub: string;
  creditId?: string;
  serviceSlug: string | null;
  areaSlugs: string[] | null;
  genders: Gender[];
  rescheduleId?: string;
};

export const STATUS_LABEL: Record<string, string> = {
  PENDING: "Pendente",
  CONFIRMED: "Confirmado",
  DONE: "Concluído",
  CANCELED: "Cancelado",
  NO_SHOW: "Faltou",
};
