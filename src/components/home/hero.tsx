"use client";

import { useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, MessageCircleQuestion, MousePointer2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Flag } from "@/components/flag";
import { Magnetic } from "@/components/motion/magnetic";
import { SplitText } from "@/components/motion/split-text";
import { HeroGlobe } from "@/components/home/globe/hero-globe";
import type { HomeCountry } from "@/lib/content/home";
import { cn } from "@/lib/utils";

const fadeUp = (delay: number) => ({
  initial: { opacity: 0, y: 18 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, delay, ease: [0.16, 1, 0.3, 1] as const },
});

/** Coupe le titre après la première virgule (« Votre voyage, » / « notre mission »). */
function splitTitle(title: string): [string, string] {
  const i = title.indexOf(",");
  return i === -1 ? [title, ""] : [title.slice(0, i + 1), title.slice(i + 1).trim()];
}

export function Hero({ countries }: { countries: HomeCountry[] }) {
  const t = useTranslations("hero");
  const tc = useTranslations("common");
  const [active, setActive] = useState<string | null>(null);
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [titleStart, titleEnd] = splitTitle(t("title"));

  // Parallaxe : les calques du fond défilent à des vitesses différentes
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const starsY = useTransform(scrollYProgress, [0, 1], ["0%", "35%"]);
  const glowY = useTransform(scrollYProgress, [0, 1], ["0%", "60%"]);
  const globeY = useTransform(scrollYProgress, [0, 1], ["0%", "18%"]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "-12%"]);

  return (
    <section
      ref={ref}
      aria-labelledby="hero-title"
      className="bg-gradient-night dark relative isolate flex min-h-svh flex-col overflow-hidden text-foreground"
    >
      {/* Fond : étoiles et halos en parallaxe */}
      <motion.div aria-hidden style={reduce ? undefined : { y: starsY }} className="hero-stars absolute inset-0 -z-10 opacity-70" />
      <motion.div
        aria-hidden
        style={reduce ? undefined : { y: glowY }}
        className="absolute top-[18%] right-[-10%] -z-10 size-[60vmax] rounded-full bg-[radial-gradient(circle,rgb(247_115_31/0.16),transparent_60%)]"
      />

      <div className="container-page grid flex-1 items-center gap-6 pt-28 pb-10 lg:grid-cols-[1.05fr_1fr] lg:pt-24">
        <motion.div style={reduce ? undefined : { y: contentY }} className="relative z-10 max-w-2xl">
          <motion.p {...fadeUp(0)} className="mb-5 text-xs font-semibold tracking-[0.22em] text-amber uppercase sm:text-sm">
            {t("eyebrow")}
          </motion.p>
          <h1 id="hero-title" className="text-[2.75rem] leading-[1.02] font-semibold sm:text-7xl xl:text-[5.25rem]">
            {/* « Votre voyage, » en clair puis « notre mission » en dégradé ambre → orange */}
            <SplitText text={titleStart} className="block" />
            <SplitText text={titleEnd} className="block" delay={0.45} gradient={["#ffb547", "#f2541b"]} />
          </h1>
          <motion.p {...fadeUp(0.9)} className="mt-6 max-w-xl text-lg text-muted-foreground sm:text-xl">
            {t("subtitle")}
          </motion.p>
          <motion.div {...fadeUp(1.05)} className="mt-8 flex flex-wrap gap-3">
            <Magnetic>
              <Button asChild size="lg">
                <Link href="/contact">
                  <MessageCircleQuestion /> {t("ctaQuestion")}
                </Link>
              </Button>
            </Magnetic>
            <Magnetic>
              <Button asChild size="lg" variant="glass">
                <Link href="/#destinations">
                  {t("ctaDestinations")} <ArrowDown />
                </Link>
              </Button>
            </Magnetic>
          </motion.div>

          {/* Pastilles pays : survol = arc illuminé sur le globe (et accès clavier) */}
          <motion.ul {...fadeUp(1.2)} className="mt-10 flex flex-wrap gap-2" aria-label={t("hint")}>
            {countries.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/pays/${c.slug}`}
                  onPointerEnter={() => setActive(c.slug)}
                  onPointerLeave={() => setActive(null)}
                  onFocus={() => setActive(c.slug)}
                  onBlur={() => setActive(null)}
                  className={cn(
                    "glass flex items-center gap-2 rounded-full px-3 py-1.5 text-sm transition-all duration-300",
                    active === c.slug && "scale-105 border-amber/70 bg-white/15",
                  )}
                >
                  <Flag iso={c.iso} /> {c.name}
                  {c.comingSoon && <span className="rounded-full bg-amber/20 px-1.5 text-[10px] font-semibold text-amber uppercase">bientôt</span>}
                </Link>
              </li>
            ))}
          </motion.ul>
          <motion.p {...fadeUp(1.4)} className="mt-4 hidden items-center gap-2 text-xs text-muted-foreground lg:flex">
            <MousePointer2 className="size-3.5" /> {t("hint")}
          </motion.p>
        </motion.div>

        <motion.div
          style={reduce ? undefined : { y: globeY }}
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.6, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto -mb-[30%] w-[115%] max-w-none sm:w-[90%] lg:-mr-[12%] lg:mb-0 lg:w-[125%]"
        >
          <HeroGlobe
            className="aspect-square w-full"
            countries={countries}
            active={active}
            onActiveChange={setActive}
            discoverLabel={tc("discover")}
            originLabel={t("from")}
          />
        </motion.div>
      </div>
    </section>
  );
}
