import { setRequestLocale } from "next-intl/server";
import { getHomeContent } from "@/lib/content/home";
import { Hero } from "@/components/home/hero";
import { AgencySection } from "@/components/home/agency-section";
import { JourneySection } from "@/components/home/journey-section";
import { CountriesSection } from "@/components/home/countries-section";
import { StatsSection } from "@/components/home/stats-section";
import { TestimonialsSection } from "@/components/home/testimonials-section";
import { FaqSection } from "@/components/home/faq-section";
import { CtaSection } from "@/components/home/cta-section";
import { JsonLd } from "@/components/seo/json-ld";
import { siteConfig } from "@/config/site";
import { htmlToText } from "@/lib/sanitize";

export const metadata = { alternates: { canonical: "/" } };

// Contenu éditable dans l'admin : régénéré au plus toutes les 5 minutes
export const revalidate = 300;

export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const content = await getHomeContent(locale);

  return (
    <main>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "TravelAgency",
            name: siteConfig.name,
            slogan: siteConfig.slogan,
            url: siteConfig.url,
            logo: `${siteConfig.url}/brand/logo.png`,
            image: `${siteConfig.url}/brand/og.jpg`,
            telephone: siteConfig.phoneDisplay,
            address: { "@type": "PostalAddress", addressLocality: "Conakry", addressCountry: "GN" },
            areaServed: "Africa",
            knowsAbout: content.countries.map((c) => `Études : ${c.name}`),
          },
          { "@context": "https://schema.org", "@type": "WebSite", name: siteConfig.name, url: siteConfig.url, inLanguage: "fr" },
          ...(content.faqs.length
            ? [
                {
                  "@context": "https://schema.org",
                  "@type": "FAQPage",
                  mainEntity: content.faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: htmlToText(f.answer) } })),
                },
              ]
            : []),
        ]}
      />
      <Hero countries={content.countries} />
      <AgencySection />
      <JourneySection />
      <CountriesSection countries={content.countries} />
      <StatsSection stats={content.stats} />
      <TestimonialsSection testimonials={content.testimonials} />
      <FaqSection faqs={content.faqs} />
      <CtaSection />
    </main>
  );
}
