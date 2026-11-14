import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Flag } from "@/components/flag";
import { Reveal, SectionHeading } from "@/components/motion/reveal";
import { TiltCard } from "@/components/home/tilt-card";
import type { HomeCountry } from "@/lib/content/home";

export function CountriesSection({ countries }: { countries: HomeCountry[] }) {
  const t = useTranslations("countries");
  const tc = useTranslations("common");

  return (
    <section id="destinations" aria-labelledby="destinations-titre" className="relative scroll-mt-20 py-24 lg:py-32">
      {/* fond nuit pour faire ressortir le verre dépoli */}
      <div className="bg-gradient-night dark absolute inset-0 -z-10" aria-hidden />
      <div className="dark container-page text-foreground">
        <SectionHeading id="destinations-titre" eyebrow={t("eyebrow")} title={t("title")} subtitle={t("subtitle")} />
        <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {countries.map((c, i) => (
            <Reveal as="li" key={c.slug} delay={(i % 3) * 0.08}>
              <TiltCard className="rounded-3xl">
                <Link
                  href={`/pays/${c.slug}`}
                  className="glass group relative flex h-full min-h-56 flex-col overflow-hidden rounded-3xl p-6"
                >
                  {/* halo aux couleurs du drapeau */}
                  <span
                    aria-hidden
                    className="absolute -top-16 -right-16 size-56 rounded-full opacity-50 blur-3xl transition-opacity duration-500 group-hover:opacity-90"
                    style={{ background: `radial-gradient(circle, ${c.accent}, ${c.accentAlt ?? c.accent} 60%, transparent 70%)` }}
                  />
                  {c.image && (
                    <Image
                      src={c.image}
                      alt=""
                      fill
                      sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="-z-10 object-cover opacity-30 transition-transform duration-700 group-hover:scale-105"
                    />
                  )}
                  <div className="relative flex items-start justify-between" style={{ transform: "translateZ(40px)" }}>
                    <span className="flex items-center gap-3">
                      <Flag iso={c.iso} className="h-10 w-15 rounded-md" title={c.name} />
                      {c.comingSoon && <span className="inline-flex items-center gap-1 rounded-full border border-amber/60 bg-amber/15 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-amber uppercase">⏳ Bientôt</span>}
                    </span>
                    <span className="flex size-10 items-center justify-center rounded-full border border-white/20 transition-all duration-500 group-hover:rotate-45 group-hover:border-orange group-hover:bg-orange group-hover:text-night">
                      <ArrowUpRight className="size-5" />
                    </span>
                  </div>
                  <div className="relative mt-auto pt-10" style={{ transform: "translateZ(30px)" }}>
                    <h3 className="text-3xl font-semibold">{c.name}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{c.tagline}</p>
                    <span className="mt-4 inline-block text-sm font-semibold text-amber">{tc("discover")}</span>
                  </div>
                  <span className="absolute inset-x-6 bottom-0 h-1 rounded-t-full" style={{ background: c.accent }} aria-hidden />
                </Link>
              </TiltCard>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}
