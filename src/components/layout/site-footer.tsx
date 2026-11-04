import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Flag } from "@/components/flag";
import { siteConfig, whatsappLink } from "@/config/site";
import type { HomeCountry, PublicSettings } from "@/lib/content/home";

export function SiteFooter({ countries, settings }: { countries: Pick<HomeCountry, "slug" | "iso" | "name">[]; settings: PublicSettings }) {
  const t = useTranslations("footer");
  const nav = useTranslations("nav");
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gradient-night dark relative mt-24 text-foreground">
      <div className="container-page grid gap-10 py-16 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="space-y-4">
          <Image src="/brand/logo.png" alt={siteConfig.name} width={200} height={124} className="h-auto w-44" />
          <p className="font-display text-lg text-amber">{t("tagline")}</p>
        </div>

        <nav aria-label={t("explore")}>
          <h2 className="mb-4 text-sm font-semibold tracking-widest text-muted-foreground uppercase">{t("explore")}</h2>
          <ul className="space-y-2 text-sm">
            <li><Link href="/" className="hover:text-amber">{nav("home")}</Link></li>
            <li><Link href="/#parcours" className="hover:text-amber">{nav("journey")}</Link></li>
            <li><Link href="/a-propos" className="hover:text-amber">{nav("agency")}</Link></li>
            <li><Link href="/contact" className="hover:text-amber">{nav("contact")}</Link></li>
            <li><Link href="/espace-client" className="hover:text-amber">{nav("clientArea")}</Link></li>
          </ul>
        </nav>

        <nav aria-label={t("destinations")}>
          <h2 className="mb-4 text-sm font-semibold tracking-widest text-muted-foreground uppercase">{t("destinations")}</h2>
          <ul className="grid grid-cols-2 gap-2 text-sm md:grid-cols-1">
            {countries.map((c) => (
              <li key={c.slug}>
                <Link href={`/pays/${c.slug}`} className="inline-flex items-center gap-2 hover:text-amber">
                  <Flag iso={c.iso} className="h-3 w-4.5" /> {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h2 className="mb-4 text-sm font-semibold tracking-widest text-muted-foreground uppercase">{t("contact")}</h2>
          <ul className="space-y-2 text-sm">
            {settings.phones.map((p) => (
              <li key={p.whatsapp}>
                <a href={whatsappLink(undefined, p.whatsapp)} target="_blank" rel="noopener noreferrer" className="hover:text-amber">
                  {p.display} (WhatsApp)
                </a>
              </li>
            ))}
            {settings.email && (
              <li>
                <a href={`mailto:${settings.email}`} className="hover:text-amber">{settings.email}</a>
              </li>
            )}
            {Object.entries(settings.social).map(([k, url]) => (
              <li key={k}>
                <a href={url} target="_blank" rel="noopener noreferrer" className="capitalize hover:text-amber">{k}</a>
              </li>
            ))}
            <li className="text-muted-foreground">{settings.address}</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-6 text-xs text-muted-foreground sm:flex-row sm:justify-between">
          <p>© {year} {siteConfig.name}. {t("rights")}</p>
          <p className="flex gap-4">
            <Link href="/confidentialite" className="hover:text-foreground">{t("privacy")}</Link>
            <Link href="/mentions-legales" className="hover:text-foreground">{t("legalNotice")}</Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
