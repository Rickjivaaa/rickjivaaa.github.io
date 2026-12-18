import type { Metadata } from "next";
import { getSettings, getTexts } from "@/lib/settings";
import { getUnits } from "@/lib/queries";
import { waLink } from "@/lib/format";
import { PageHero } from "@/components/shared";
import { FacebookIcon, InstagramIcon, WhatsAppIcon } from "@/components/social-icons";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Fale conosco" };

export default async function ContatoPage() {
  const [s, units, tx] = await Promise.all([getSettings(), getUnits(), getTexts()]);
  const channels = [
    { href: waLink(s.contact.whatsapp, s.contact.whatsappMessage), label: "WhatsApp", sub: s.contact.whatsappLabel, Icon: WhatsAppIcon, bg: "#25D366" },
    { href: s.contact.instagram, label: "Instagram", sub: s.contact.instagramHandle, Icon: InstagramIcon, bg: "#dc2743" },
    { href: s.contact.facebook, label: "Facebook", sub: "/freelaserclinic", Icon: FacebookIcon, bg: "#1877F2" },
  ];
  return (
    <>
      <PageHero kicker={tx("contato_kicker")} title={tx("contato_title")} sub={tx("contato_sub")} image={tx("contato_image") || undefined} />
      <section className="mx-auto grid max-w-7xl gap-10 px-4 pb-28 sm:px-6 lg:grid-cols-[1.2fr_1fr]">
        <div data-reveal>
          <ContactForm whatsapp={s.contact.whatsapp} units={units.map((u) => u.name)} />
        </div>
        <div className="space-y-4" data-reveal data-reveal-delay={120}>
          {channels.map(({ href, label, sub, Icon, bg }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="card group flex items-center gap-5 p-5 transition-transform hover:-translate-y-1">
              <span className="grid size-14 place-items-center rounded-2xl text-white transition-transform group-hover:rotate-6" style={{ background: bg }}>
                <Icon className="size-7" />
              </span>
              <span>
                <span className="font-heading block text-3xl">{label}</span>
                <span className="text-sm text-muted">{sub}</span>
              </span>
            </a>
          ))}
          <div className="card p-5 text-sm">
            <p className="font-bold">SAC</p>
            <p className="text-muted">{s.contact.sac}</p>
          </div>
        </div>
      </section>
    </>
  );
}
