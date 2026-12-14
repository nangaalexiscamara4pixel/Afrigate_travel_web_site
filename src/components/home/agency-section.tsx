import { useTranslations } from "next-intl";
import { ArrowRight, Compass, HeartHandshake, Languages, ListChecks } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Reveal, SectionHeading } from "@/components/motion/reveal";

const points = [
  { key: "personal", icon: HeartHandshake },
  { key: "transparent", icon: ListChecks },
  { key: "network", icon: Compass },
  { key: "english", icon: Languages },
] as const;

export function AgencySection() {
  const t = useTranslations("agency");
  return (
    <section aria-labelledby="agence-titre" className="container-page grid gap-12 py-24 lg:grid-cols-2 lg:items-center lg:py-32">
      <div className="space-y-6">
        <SectionHeading id="agence-titre" eyebrow={t("eyebrow")} title={t("title")} />
        <Reveal delay={0.1}>
          <p className="text-lg text-muted-foreground">{t.rich("body", { b: (c) => <strong className="font-semibold text-foreground">{c}</strong> })}</p>
        </Reveal>
        <Reveal delay={0.2}>
          <Button asChild variant="link" className="px-0">
            <Link href="/a-propos">
              {t("more")} <ArrowRight />
            </Link>
          </Button>
        </Reveal>
      </div>
      <ul className="grid gap-4">
        {points.map(({ key, icon: Icon }, i) => (
          <Reveal as="li" key={key} delay={0.1 + i * 0.12}>
            <div className="group flex items-center gap-5 rounded-2xl border bg-card p-5 shadow-soft transition-all duration-500 hover:-translate-y-1 hover:border-orange/40 hover:shadow-glow">
              <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground transition-transform duration-500 group-hover:rotate-[-8deg] group-hover:scale-110">
                <Icon className="size-6" />
              </span>
              <span className="font-display text-lg font-medium">{t(`points.${key}`)}</span>
            </div>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
