import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { pageText } from "@/lib/page-texts";
import { getCartCount, getUnits } from "@/lib/queries";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { FloatingSocial } from "@/components/floating-social";
import { SmoothScroll } from "@/components/smooth-scroll";
import { WelcomePopup } from "@/components/popup/welcome-popup";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [s, user, units] = await Promise.all([getSettings(), getCurrentUser(), getUnits()]);
  const cartCount = user ? await getCartCount(user.id) : 0;

  return (
    <>
      <SmoothScroll />
      <SiteHeader
        logo={s.brand.logo}
        user={user ? { name: user.name, role: user.role } : null}
        cartCount={cartCount}
        labels={Object.fromEntries(["nav_servicos", "nav_mapa", "nav_unidades", "nav_loja", "nav_blog", "nav_contato"].map((k) => [k, pageText(s.pages, k)]))}
      />
      <main id="conteudo">{children}</main>
      <SiteFooter s={s} units={units} />
      <FloatingSocial whatsapp={s.contact.whatsapp} message={s.contact.whatsappMessage} instagram={s.contact.instagram} />
      {s.popup.enabled && (
        <WelcomePopup
          delaySeconds={s.popup.delaySeconds}
          title={s.popup.title}
          text={s.popup.text}
          image={s.popup.image}
          gameEnabled={s.game.enabled}
          regulation={s.game.regulation}
          loggedIn={!!user}
          seenOnServer={!!user?.popupSeenAt}
        />
      )}
    </>
  );
}
