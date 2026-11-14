import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { ChevronRight, MessageCircleQuestion, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Flag } from "@/components/flag";
import { Magnetic } from "@/components/motion/magnetic";
import { Reveal } from "@/components/motion/reveal";
import { SplitText } from "@/components/motion/split-text";
import { CountryNav } from "@/components/country/country-nav";
import { CountryBlockView } from "@/components/country/country-blocks";
import { JsonLd } from "@/components/seo/json-ld";
import { getCountryPage, getCountrySlugs } from "@/lib/content/country";
import { htmlToText } from "@/lib/sanitize";
import { countryAccentVars, isComingSoon } from "@/lib/utils";
import { siteConfig, whatsappLink } from "@/config/site";

type Params = { params: Promise<{ locale: string; slug: string }> };

export const revalidate = 300;
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getCountrySlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale, slug } = await params;
  const c = await getCountryPage(slug, locale);
  if (!c) return {};
  const description = c.comingSoon || isComingSoon(c.seoDescription)
    ? `Études : ${c.name}. Procédure bientôt disponible — posez vos questions à AFRIGATE TRAVEL dès maintenant.`
    : c.seoDescription || htmlToText(c.intro).slice(0, 160);
  return {
    title: c.seoTitle,
    description,
    alternates: { canonical: `/pays/${c.slug}` },
    openGraph: {
      title: `${c.seoTitle} | ${siteConfig.name}`,
      description,
      url: `/pays/${c.slug}`,
      images: c.heroImage ? [{ url: c.heroImage }] : undefined,
    },
  };
}

export default async function CountryPage({ params }: Params) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const c = await getCountryPage(slug, locale);
  if (!c) notFound();
  const t = await getTranslations("countryPage");

  const anchors = c.blocks.map((b, i) => ({ id: `${b.kind}-${i}`, label: b.title }));
  const nav = [...anchors, ...(c.faqs.length ? [{ id: "faq", label: t("faq") }] : [])];
  const interestedHref = { pathname: "/contact", query: { pays: c.slug } } as const;

  return (
    <main className="country-scope" style={countryAccentVars(c.accent) as React.CSSProperties}>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Accueil", item: siteConfig.url },
              { "@type": "ListItem", position: 2, name: c.name, item: `${siteConfig.url}/pays/${c.slug}` },
            ],
          },
          ...(c.faqs.length && !c.comingSoon
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: c.faqs.map((f) => ({
                    "@type": "Question",
                    name: f.question,
                    acceptedAnswer: { "@type": "Answer", text: htmlToText(f.answer) },
                  })),
                },
              ]
            : []),
        ]}
      />

      {/* Hero propre au pays */}
      <section className="bg-gradient-night dark relative isolate overflow-hidden pt-32 pb-20 text-foreground sm:pt-40 sm:pb-28">
        <div
          aria-hidden
          className="absolute -top-40 -right-40 -z-10 size-[44rem] rounded-full opacity-45 blur-3xl"
          style={{ background: `radial-gradient(circle, ${c.accent}, ${c.accentAlt ?? c.accent} 55%, transparent 70%)` }}
        />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-1.5" style={{ background: `linear-gradient(90deg, ${c.accent}, ${c.accentAlt ?? c.accent})` }} />
        <div className="container-page grid items-center gap-10 lg:grid-cols-[1fr_auto]">
          <div>
          <nav aria-label="Fil d'Ariane" className="mb-8 flex items-center gap-1.5 text-sm text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Accueil</Link>
            <ChevronRight className="size-3.5" />
            <Link href="/#destinations" className="hover:text-foreground">Destinations</Link>
            <ChevronRight className="size-3.5" />
            <span aria-current="page" className="text-foreground">{c.name}</span>
          </nav>
          <Flag iso={c.iso} className="h-14 w-21 rounded-lg shadow-glow" title={c.name} />
          <p className="mt-6 text-xs font-semibold tracking-[0.22em] text-amber uppercase sm:text-sm">{t("eyebrow")}</p>
          <h1 className="mt-2 text-5xl font-semibold sm:text-7xl">
            <SplitText text={c.name} />
          </h1>
          {c.comingSoon && (
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-amber/60 bg-amber/15 px-4 py-1.5 text-sm font-semibold text-amber">
              ⏳ Bientôt disponible
            </p>
          )}
          <p className="mt-4 max-w-2xl text-xl text-muted-foreground">{c.tagline}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Magnetic>
              <Button asChild size="lg">
                <Link href={interestedHref}>
                  <MessageCircleQuestion /> {t("interested")}
                </Link>
              </Button>
            </Magnetic>
            <Button asChild size="lg" variant="glass">
              <a href={whatsappLink(t("whatsappPrefill", { country: c.name }))} target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            </Button>
          </div>
          </div>

          {/* Image du pays (Admin → Pays → Image du bandeau), dans un cadre aux couleurs du drapeau */}
          {c.heroImage && (
            <Reveal className="relative mx-auto w-full max-w-xs sm:max-w-sm lg:w-[22rem]">
              <div
                aria-hidden
                className="absolute -inset-3 rotate-3 rounded-[2.25rem] opacity-80"
                style={{ background: `linear-gradient(135deg, ${c.accent}, ${c.accentAlt ?? c.accent})` }}
              />
              <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border-4 border-white/90 bg-white shadow-glow">
                <Image src={c.heroImage} alt={`Étudier : ${c.name}`} fill priority sizes="(min-width: 1024px) 352px, 384px" className="object-cover object-top" />
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {c.comingSoon ? (
        <div className="container-page py-16 lg:py-24">
          <Reveal>
            <div className="relative mx-auto max-w-3xl overflow-hidden rounded-[2rem] border bg-card p-8 text-center shadow-soft sm:p-12">
              <div aria-hidden className="absolute inset-x-0 top-0 h-1.5" style={{ background: `linear-gradient(90deg, ${c.accent}, ${c.accentAlt ?? c.accent})` }} />
              <p className="text-5xl">⏳</p>
              <h2 className="mt-4 text-2xl font-semibold sm:text-4xl">La procédure pour {c.name} arrive bientôt</h2>
              <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                Notre équipe prépare les informations détaillées (étapes, documents, frais). En attendant, posez-nous vos
                questions : un conseiller vous répond et vous guide dès maintenant.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg">
                  <Link href={interestedHref}>
                    <MessageCircleQuestion /> {t("interested")}
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="/#destinations">Voir les autres destinations</Link>
                </Button>
              </div>
            </div>
          </Reveal>
        </div>
      ) : (
      <>
      {/* Sous le bandeau (pas de chevauchement), puis collé juste sous la barre du haut */}
      <div className="sticky top-[76px] z-30 mt-4 bg-background/95 py-2 backdrop-blur-md">
        <div className="container-page">
          <CountryNav items={nav} />
        </div>
      </div>

      <div className="container-page grid gap-20 py-16 lg:py-24">
        {c.intro && (
          <Reveal>
            <div className="prose-content max-w-3xl text-xl leading-relaxed" dangerouslySetInnerHTML={{ __html: c.intro }} />
          </Reveal>
        )}
        {c.blocks.map((b, i) => (
          <CountryBlockView key={b.id} block={b} anchor={anchors[i].id} />
        ))}

        {c.faqs.length > 0 && (
          <section id="faq" aria-labelledby="faq-pays-titre" className="scroll-mt-40">
            <h2 id="faq-pays-titre" className="text-2xl font-semibold sm:text-3xl">
              {t("faqTitle", { country: c.name })}
            </h2>
            <div className="mt-6 grid gap-3">
              {c.faqs.map((f) => (
                <details key={f.id} className="group rounded-2xl border bg-card shadow-soft open:border-[color-mix(in_oklab,var(--country-accent),transparent_50%)]">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-display text-lg font-medium [&::-webkit-details-marker]:hidden">
                    {f.question}
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted transition-transform duration-300 group-open:rotate-45">
                      <Plus className="size-4" />
                    </span>
                  </summary>
                  <div className="prose-content px-5 pb-5 text-muted-foreground" dangerouslySetInnerHTML={{ __html: f.answer }} />
                </details>
              ))}
            </div>
          </section>
        )}

        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] border bg-card p-8 shadow-soft sm:p-12">
            <div aria-hidden className="absolute inset-y-0 left-0 w-1.5" style={{ background: c.accent }} />
            <h2 className="text-2xl font-semibold sm:text-4xl">{t("ctaTitle", { country: c.name })}</h2>
            <p className="mt-3 max-w-2xl text-muted-foreground">{t("ctaBody")}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href={interestedHref}>{t("interested")}</Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/rendez-vous">{t("book")}</Link>
              </Button>
            </div>
          </div>
        </Reveal>
      </div>
      </>
      )}
    </main>
  );
}
