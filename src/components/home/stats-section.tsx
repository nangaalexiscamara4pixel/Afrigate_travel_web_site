"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";
import { useTranslations } from "next-intl";
import type { HomeStat } from "@/lib/content/home";

function Counter({ stat }: { stat: HomeStat }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  const [value, setValue] = useState(reduce ? stat.value : 0);

  useEffect(() => {
    if (!inView || reduce) return;
    const controls = animate(0, stat.value, {
      duration: 2.2,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setValue(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, reduce, stat.value]);

  return (
    <span ref={ref} className="tabular-nums">
      {stat.prefix}
      {value.toLocaleString("fr-FR")}
      {stat.suffix}
    </span>
  );
}

/** Chiffres clés animés — valeurs modifiables dans l'admin (table site_stats). */
export function StatsSection({ stats }: { stats: HomeStat[] }) {
  const t = useTranslations("stats");
  if (!stats.length) return null;
  return (
    <section aria-label={t("eyebrow")} className="container-page py-20">
      <dl className="grid gap-8 rounded-3xl border bg-card p-8 shadow-soft sm:grid-cols-3 sm:p-12">
        {stats.map((s) => (
          <div key={s.key} className="flex flex-col-reverse text-center">
            <dt className="mt-2 text-sm text-muted-foreground">{s.label}</dt>
            <dd className="font-display text-5xl font-semibold text-highlight sm:text-6xl">
              <Counter stat={s} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
