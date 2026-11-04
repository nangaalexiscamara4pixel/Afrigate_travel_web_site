import { useTranslations } from "next-intl";
import { CalendarDays, MessageCircleQuestion } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Magnetic } from "@/components/motion/magnetic";
import { Reveal } from "@/components/motion/reveal";

export function CtaSection() {
  const t = useTranslations("cta");
  return (
    <section className="container-page py-12">
      <Reveal>
        <div className="bg-gradient-night dark relative isolate overflow-hidden rounded-[2rem] px-6 py-16 text-center text-foreground sm:px-16 sm:py-20">
          <div aria-hidden className="absolute -bottom-32 left-1/2 -z-10 size-[36rem] -translate-x-1/2 rounded-full bg-orange/25 blur-3xl" />
          <h2 className="mx-auto max-w-3xl text-3xl font-semibold sm:text-5xl">{t("title")}</h2>
          <p className="mx-auto mt-5 max-w-2xl text-lg text-muted-foreground">{t("body")}</p>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Magnetic>
              <Button asChild size="lg">
                <Link href="/contact">
                  <MessageCircleQuestion /> {t("ask")}
                </Link>
              </Button>
            </Magnetic>
            <Magnetic>
              <Button asChild size="lg" variant="glass">
                <Link href="/rendez-vous">
                  <CalendarDays /> {t("book")}
                </Link>
              </Button>
            </Magnetic>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
