import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { WhatsAppFab } from "@/components/layout/whatsapp-fab";
import { SmoothScroll } from "@/components/motion/smooth-scroll";
import { CustomCursor } from "@/components/motion/custom-cursor";
import { getHomeContent, getPublicSettings } from "@/lib/content/home";

/** Habillage du site public (l'admin et l'espace client auront le leur). */
export default async function SiteLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const [{ countries }, settings] = await Promise.all([getHomeContent(locale), getPublicSettings()]);

  return (
    <>
      <SmoothScroll />
      <CustomCursor />
      <SiteHeader />
      <div id="contenu">{children}</div>
      <SiteFooter countries={countries} settings={settings} />
      <WhatsAppFab />
    </>
  );
}
