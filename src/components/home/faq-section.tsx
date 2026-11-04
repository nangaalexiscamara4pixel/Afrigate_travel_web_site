import { useTranslations } from "next-intl";
import { Plus } from "lucide-react";
import { Reveal, SectionHeading } from "@/components/motion/reveal";
import type { HomeFaq } from "@/lib/content/home";

/**
 * FAQ en accordéon natif (<details>) : accessible au clavier sans JavaScript.
 * Les réponses sont du HTML saisi dans l'éditeur de l'admin (assaini à l'enregistrement).
 */
export function FaqSection({ faqs }: { faqs: HomeFaq[] }) {
  const t = useTranslations("faq");
  if (!faqs.length) return null;
  return (
    <section aria-labelledby="faq-titre" className="container-page grid gap-10 py-24 lg:grid-cols-[1fr_1.4fr]">
      <SectionHeading id="faq-titre" eyebrow={t("eyebrow")} title={t("title")} />
      <div className="grid gap-3">
        {faqs.map((f, i) => (
          <Reveal key={f.id} delay={i * 0.06}>
            <details className="group rounded-2xl border bg-card shadow-soft open:border-orange/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-display text-lg font-medium [&::-webkit-details-marker]:hidden">
                {f.question}
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted transition-transform duration-300 group-open:rotate-45 group-open:bg-orange group-open:text-night">
                  <Plus className="size-4" />
                </span>
              </summary>
              <div
                className="prose-content px-5 pb-5 text-muted-foreground"
                dangerouslySetInnerHTML={{ __html: f.answer }}
              />
            </details>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
