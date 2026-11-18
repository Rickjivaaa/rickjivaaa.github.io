import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getSettings } from "@/lib/settings";

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const base = process.env.APP_URL || "http://localhost:3000";
  return {
    metadataBase: new URL(base),
    title: { default: s.seo.title, template: `%s · Freelaser Clinic` },
    description: s.seo.description,
    icons: { icon: "/icon.png", apple: "/icon.png" },
    openGraph: { type: "website", locale: "pt_BR", siteName: "Freelaser Clinic", images: [s.seo.ogImage] },
  };
}

export const viewport: Viewport = { themeColor: "#990099", width: "device-width", initialScale: 1 };

const SAFE_COLOR = /^#[0-9a-fA-F]{3,8}$/;
const SAFE_FONT = /^[A-Za-z0-9 ]{2,40}$/;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { brand } = await getSettings();
  const c = (v: string, d: string) => (SAFE_COLOR.test(v) ? v : d);
  const f = (v: string, d: string) => (SAFE_FONT.test(v) ? v : d);
  const heading = f(brand.headingFont, "Oswald");
  const body = f(brand.bodyFont, "Manrope");
  const fontsHref = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(heading)}:wght@500;600;700&family=${encodeURIComponent(body)}:wght@400;500;600;700;800&display=swap`;
  const tokens = `:root{--brand:${c(brand.primary, "#990099")};--accent:${c(brand.accent, "#FF9011")};--bg:${c(brand.bg, "#FBFBFD")};--ink:${c(brand.text, "#1D1D1F")};--font-heading:"${heading}";--font-body:"${body}"}`;

  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href={fontsHref} />
        <style dangerouslySetInnerHTML={{ __html: tokens }} />
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
