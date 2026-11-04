import type { Metadata } from "next";
import Image from "next/image";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { HeartHandshake, MapPin, Phone, ShieldCheck, Sparkles } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { SplitText } from "@/components/motion/split-text";
import { CtaSection } from "@/components/home/cta-section";
import { JsonLd } from "@/components/seo/json-ld";
import { siteConfig, whatsappLink } from "@/config/site";
import { team } from "@/config/team";
import { getPublicSettings } from "@/lib/content/home";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const t = await getTranslations({ locale: (await params).locale, namespace: "about" });
  return { title: t("title"), description: t.raw("lead").replace(/<\/?b>/g, ""), alternates: { canonical: "/a-propos" } };
}

/** Mise en gras : <b>…</b> dans les traductions. */
const b = (chunks: React.ReactNode) => <strong className="font-semibold text-foreground">{chunks}</strong>;

/** Mise en gras : **…** dans les textes de l'équipe. */
function withBold(text: string) {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <strong key={i} className="font-semibold text-foreground">{part}</strong> : part));
}

const values = [
  { key: "trust", icon: ShieldCheck },
  { key: "clarity", icon: Sparkles },
  { key: "care", icon: HeartHandshake },
] as const;

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("about");
  const settings = await getPublicSettings();

  return (
    <main>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "TravelAgency",
          name: siteConfig.name,
          slogan: siteConfig.slogan,
          url: siteConfig.url,
          logo: `${siteConfig.url}/brand/logo.png`,
          telephone: [siteConfig.phoneDisplay, siteConfig.phoneDisplay2],
          founder: { "@type": "Person", name: "Nanga Alexis Camara", jobTitle: "Co-fondateur" },
          address: { "@type": "PostalAddress", addressLocality: "Conakry", addressCountry: "GN" },
        }}
      />
      <section className="bg-gradient-night dark relative overflow-hidden pt-36 pb-24 text-foreground">
        <div className="container-page grid items-center gap-10 lg:grid-cols-[1.3fr_1fr]">
          <div>
            <h1 className="text-5xl font-semibold sm:text-7xl">
              <SplitText text={t("title")} gradient={["#ffb547", "#f2541b"]} />
            </h1>
            <p className="mt-6 max-w-2xl text-xl text-muted-foreground">{t.rich("lead", { b })}</p>
          </div>
          <Reveal>
            <Image src="/brand/logo.png" alt={siteConfig.name} width={420} height={260} className="mx-auto h-auto w-72 sm:w-96" />
          </Reveal>
        </div>
      </section>

      <div className="container-page grid gap-16 py-20 lg:grid-cols-2">
        <Reveal>
          <h2 className="text-3xl font-semibold">{t("storyTitle")}</h2>
          <p className="mt-4 text-lg text-muted-foreground">{t.rich("story", { b })}</p>
        </Reveal>
        <Reveal delay={0.1}>
          <h2 className="text-3xl font-semibold">{t("missionTitle")}</h2>
          <p className="mt-4 font-display text-xl font-medium text-highlight">{t("missionLead")}</p>
          <p className="mt-3 text-lg text-muted-foreground">{t.rich("mission", { b })}</p>
        </Reveal>
      </div>

      <section className="container-page py-10" aria-labelledby="valeurs">
        <h2 id="valeurs" className="text-3xl font-semibold">{t("valuesTitle")}</h2>
        <ul className="mt-8 grid gap-5 md:grid-cols-3">
          {values.map(({ key, icon: Icon }, i) => (
            <Reveal as="li" key={key} delay={i * 0.1}>
              <div className="h-full rounded-3xl border bg-card p-7 shadow-soft">
                <Icon className="size-8 text-highlight" />
                <h3 className="mt-4 text-xl font-semibold">{t(`values.${key}`)}</h3>
                <p className="mt-2 text-muted-foreground">{t.rich(`values.${key}Text`, { b })}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="container-page py-16" aria-labelledby="equipe">
        <h2 id="equipe" className="text-3xl font-semibold">{t("teamTitle")}</h2>
        <ul className="mt-8 grid gap-6">
          {team.map((m) => (
            <Reveal as="li" key={m.name}>
              <article className="grid gap-6 rounded-3xl border bg-card p-6 shadow-soft sm:p-8 md:grid-cols-[auto_1fr]">
                {m.photo ? (
                  <Image src={m.photo} alt={m.name} width={160} height={160} className="size-32 rounded-2xl object-cover sm:size-40" />
                ) : (
                  <span aria-hidden className="flex size-32 items-center justify-center rounded-2xl bg-gradient-to-br from-amber to-orange font-display text-4xl font-semibold text-night sm:size-40">
                    {m.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
                  </span>
                )}
                <div>
                  <h3 className="text-2xl font-semibold">{m.name}</h3>
                  <p className="mt-1 font-medium text-highlight">{m.role} – Afrigate Travel</p>
                  <div className="mt-4 grid gap-3 text-muted-foreground">
                    {m.bio.map((para, i) => (
                      <p key={i}>{withBold(para)}</p>
                    ))}
                  </div>
                  {m.motto && <p className="mt-3 font-display text-lg font-semibold text-foreground">{m.motto}</p>}
                </div>
              </article>
            </Reveal>
          ))}
        </ul>
      </section>

      <div className="container-page pb-16">
        <Reveal>
          <div className="rounded-3xl border bg-card p-7 shadow-soft">
            <h2 className="text-2xl font-semibold">{t("contactTitle")}</h2>
            <p className="mt-4 flex items-center gap-3 text-muted-foreground">
              <MapPin className="size-5 shrink-0 text-highlight" /> {settings.address}
            </p>
            {settings.phones.map((ph) => (
              <p key={ph.whatsapp} className="mt-3 flex items-center gap-3">
                <Phone className="size-5 text-highlight" />
                <a href={whatsappLink(undefined, ph.whatsapp)} target="_blank" rel="noopener noreferrer" className="hover:underline">
                  {ph.display} (WhatsApp)
                </a>
              </p>
            ))}
          </div>
        </Reveal>
      </div>

      <CtaSection />
    </main>
  );
}
