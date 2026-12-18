import Link from "next/link";
import Image from "next/image";
import type { Settings } from "@/lib/settings";
import { pageText } from "@/lib/page-texts";
import { waLink } from "@/lib/format";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "./social-icons";

type UnitLite = { slug: string; name: string; address: string; city: string };

export function SiteFooter({ s, units }: { s: Settings; units: UnitLite[] }) {
  const t = (k: string) => pageText(s.pages, k);
  return (
    <footer className="relative overflow-hidden bg-brand pt-20 pb-28 text-white">
      <div className="blob -top-40 -right-40 size-[28rem] bg-accent/25" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <Image src={s.brand.logoFooter} alt="Freelaser Clinic" width={180} height={50} className="h-10 w-auto" />
          <p className="font-heading mt-6 text-4xl">{s.company.slogan}</p>
          <p className="mt-3 text-sm text-white/80">
            {s.company.name} · desde {s.company.since} em {s.company.city}.
          </p>
          <div className="mt-6 flex gap-3">
            <a href={waLink(s.contact.whatsapp, s.contact.whatsappMessage)} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid size-11 place-items-center rounded-full bg-white/10 transition hover:bg-accent hover:text-ink">
              <WhatsAppIcon className="size-5" />
            </a>
            <a href={s.contact.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className="grid size-11 place-items-center rounded-full bg-white/10 transition hover:bg-accent hover:text-ink">
              <InstagramIcon className="size-5" />
            </a>
            <a href={s.contact.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid size-11 place-items-center rounded-full bg-white/10 transition hover:bg-accent hover:text-ink">
              <FacebookIcon className="size-5" />
            </a>
          </div>
        </div>

        <div>
          <h2 className="mb-4 text-xl text-accent">{t("footer_unitsTitle")}</h2>
          <ul className="space-y-4 text-sm">
            {units.map((u) => (
              <li key={u.slug}>
                <Link href={`/unidades#${u.slug}`} className="font-bold hover:text-accent">
                  {u.name}
                </Link>
                <p className="text-white/75">
                  {u.address} — {u.city}
                </p>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-xl text-accent">{t("footer_navTitle")}</h2>
          <ul className="space-y-2 text-sm">
            {[
              ["/servicos", t("footer_nav_servicos")],
              ["/agendar", t("footer_nav_agendar")],
              ["/loja", t("footer_nav_loja")],
              ["/blog", t("footer_nav_blog")],
              ["/contato", t("footer_nav_contato")],
              ["/conta", t("footer_nav_conta")],
            ].map(([h, l]) => (
              <li key={h}>
                <Link href={h} className="hover:text-accent">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-xl text-accent">{t("footer_supportTitle")}</h2>
          <ul className="space-y-2 text-sm">
            <li>Agendamentos (WhatsApp): {s.contact.whatsappLabel}</li>
            <li>SAC: {s.contact.sac}</li>
            <li>E-mail: {s.contact.email}</li>
          </ul>
          <h2 className="mt-8 mb-4 text-xl text-accent">{t("footer_legalTitle")}</h2>
          <ul className="space-y-2 text-sm">
            {[
              ["privacidade", t("footer_legal_privacidade")],
              ["termos", t("footer_legal_termos")],
              ["trocas", t("footer_legal_trocas")],
              ["promocoes", t("footer_legal_promocoes")],
            ].map(([h, l]) => (
              <li key={h}>
                <Link href={`/legal/${h}`} className="hover:text-accent">
                  {l}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="relative mx-auto mt-16 max-w-7xl px-4 text-xs text-white/60 sm:px-6">
        © {new Date().getFullYear()} {s.company.brand} · CNPJ {s.company.cnpj}
      </p>
    </footer>
  );
}
