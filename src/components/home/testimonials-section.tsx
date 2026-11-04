"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Flag } from "@/components/flag";
import { SectionHeading } from "@/components/motion/reveal";
import type { HomeTestimonial } from "@/lib/content/home";
import { cn } from "@/lib/utils";

const AUTOPLAY_MS = 7000;

export function TestimonialsSection({ testimonials }: { testimonials: HomeTestimonial[] }) {
  const t = useTranslations("testimonials");
  const reduce = useReducedMotion();
  const [[index, dir], setState] = useState<[number, number]>([0, 1]);
  const [paused, setPaused] = useState(false);
  const count = testimonials.length;

  const go = useCallback(
    (delta: number) => setState(([i]) => [(i + delta + count) % count, delta]),
    [count],
  );

  useEffect(() => {
    if (paused || reduce || count < 2) return;
    const id = setInterval(() => go(1), AUTOPLAY_MS);
    return () => clearInterval(id);
  }, [paused, reduce, count, go]);

  if (!count) return null;
  const item = testimonials[index];

  return (
    <section aria-labelledby="temoignages-titre" className="container-page py-24">
      <SectionHeading id="temoignages-titre" eyebrow={t("eyebrow")} title={t("title")} align="center" />
      <div
        className="relative mx-auto mt-12 max-w-3xl"
        onPointerEnter={() => setPaused(true)}
        onPointerLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        aria-roledescription="carrousel"
      >
        <div className="relative min-h-72 overflow-hidden rounded-3xl border bg-card p-8 shadow-soft sm:p-12">
          <Quote className="absolute top-6 right-6 size-16 text-orange/15" aria-hidden />
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.figure
              key={item.id}
              custom={dir}
              initial={{ opacity: 0, x: dir * 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -60 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              drag={count > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.25}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) go(1);
                else if (info.offset.x > 60) go(-1);
              }}
              className="cursor-grab active:cursor-grabbing"
              aria-live="polite"
            >
              <blockquote className="font-display text-xl leading-relaxed sm:text-2xl">« {item.quote} »</blockquote>
              <figcaption className="mt-8 flex items-center gap-4">
                {item.photo ? (
                  <Image src={item.photo} alt="" width={56} height={56} className="size-14 rounded-full object-cover" />
                ) : (
                  <span className="flex size-14 items-center justify-center rounded-full bg-accent font-display text-xl font-semibold text-accent-foreground">
                    {item.author.replace(/\[.*?\]\s*/, "").charAt(0) || "?"}
                  </span>
                )}
                <span>
                  <span className="flex items-center gap-2 font-semibold">
                    {item.author} {item.countryIso && <Flag iso={item.countryIso} />}
                  </span>
                  <span className="text-sm text-muted-foreground">{item.detail}</span>
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        {count > 1 && (
          <div className="mt-6 flex items-center justify-center gap-4">
            <Button variant="outline" size="icon" onClick={() => go(-1)} aria-label={t("previous")}>
              <ChevronLeft />
            </Button>
            <div className="flex gap-2">
              {testimonials.map((x, i) => (
                <button
                  key={x.id}
                  onClick={() => setState(([cur]) => [i, i > cur ? 1 : -1])}
                  aria-label={t("goTo", { n: i + 1 })}
                  aria-current={i === index}
                  className={cn(
                    "h-2 rounded-full transition-all duration-500",
                    i === index ? "w-8 bg-orange" : "w-2 bg-border hover:bg-muted-foreground",
                  )}
                />
              ))}
            </div>
            <Button variant="outline" size="icon" onClick={() => go(1)} aria-label={t("next")}>
              <ChevronRight />
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
