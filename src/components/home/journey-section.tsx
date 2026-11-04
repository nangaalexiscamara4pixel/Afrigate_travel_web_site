"use client";

import { useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { GraduationCap, Plane, Stamp } from "lucide-react";
import { SectionHeading } from "@/components/motion/reveal";

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

const steps = [
  { key: "admission", icon: GraduationCap },
  { key: "visa", icon: Stamp },
  { key: "departure", icon: Plane },
] as const;

// Trajectoire de l'avion (viewBox 1200 × 260) passant au-dessus des 3 étapes (x = 200, 600, 1000)
const PATH = "M 40 200 C 120 200, 140 70, 200 70 S 420 210, 600 150 S 860 40, 1000 70 S 1130 150, 1170 30";

/**
 * Timeline « Admission → Visa → Départ ».
 * Grand écran : section épinglée, l'avion suit la courbe au fil du défilement.
 * Mobile : timeline verticale, la ligne se remplit et l'avion descend.
 */
export function JourneySection() {
  const t = useTranslations("journey");
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      el.querySelectorAll<HTMLElement>("[data-step]").forEach((s) => s.setAttribute("data-on", ""));
      return;
    }

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      const lightSteps = (scope: Element, progress: number, thresholds: number[]) =>
        scope.querySelectorAll<HTMLElement>("[data-step]").forEach((s, i) => {
          s.toggleAttribute("data-on", progress >= thresholds[i]);
        });

      mm.add("(min-width: 1024px)", () => {
        const path = el.querySelector<SVGPathElement>("#trajet")!;
        const len = path.getTotalLength();
        gsap.set("#trajet-trace", { strokeDasharray: len, strokeDashoffset: len });
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el.querySelector("[data-pin]"),
            start: "center center",
            end: "+=1400",
            pin: true,
            scrub: 0.6,
            onUpdate: (st) => lightSteps(el.querySelector("[data-pin]")!, st.progress, [0.08, 0.45, 0.82]),
          },
        });
        tl.to("#trajet-trace", { strokeDashoffset: 0 }, 0).to(
          "#avion",
          { motionPath: { path, align: path, alignOrigin: [0.5, 0.5], autoRotate: true } },
          0,
        );
      });

      mm.add("(max-width: 1023px)", () => {
        gsap.fromTo(
          "#ligne-mobile",
          { scaleY: 0 },
          {
            scaleY: 1,
            ease: "none",
            scrollTrigger: {
              trigger: el.querySelector("[data-mobile]"),
              start: "top 70%",
              end: "bottom 60%",
              scrub: 0.4,
              onUpdate: (st) => lightSteps(el.querySelector("[data-mobile]")!, st.progress, [0.02, 0.45, 0.9]),
            },
          },
        );
        gsap.fromTo(
          "#avion-mobile",
          { top: "0%" },
          {
            top: "100%",
            ease: "none",
            scrollTrigger: { trigger: el.querySelector("[data-mobile]"), start: "top 70%", end: "bottom 60%", scrub: 0.4 },
          },
        );
      });
    }, el);

    return () => ctx.revert();
  }, []);

  const card = (key: (typeof steps)[number]["key"], Icon: (typeof steps)[number]["icon"], i: number) => (
    <div
      data-step
      className="group/step h-full rounded-2xl border bg-card p-6 opacity-50 shadow-soft transition-all duration-700 data-on:-translate-y-1 data-on:border-orange/40 data-on:opacity-100 data-on:shadow-glow"
    >
      <div className="flex items-center gap-3">
        <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors duration-700 group-data-on/step:bg-orange group-data-on/step:text-night">
          <Icon className="size-6" />
        </span>
        <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">{t("step", { n: i + 1 })}</span>
      </div>
      <h3 className="mt-4 text-2xl font-semibold">{t(key)}</h3>
      <p className="mt-2 text-muted-foreground">{t(`${key}Text`)}</p>
    </div>
  );

  return (
    <section ref={root} id="parcours" aria-labelledby="parcours-titre" className="scroll-mt-20 overflow-hidden py-24 lg:py-0">
      {/* Grand écran : section épinglée */}
      <div data-pin className="container-page hidden min-h-svh flex-col justify-center gap-10 lg:flex">
        <SectionHeading id="parcours-titre" eyebrow={t("eyebrow")} title={t("title")} align="center" />
        <div className="relative">
          <svg viewBox="0 0 1200 260" className="h-auto w-full overflow-visible" aria-hidden>
            <path id="trajet" d={PATH} fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="6 10" className="text-border" />
            <path id="trajet-trace" d={PATH} fill="none" stroke="url(#degrade-trajet)" strokeWidth="3" strokeLinecap="round" />
            <defs>
              <linearGradient id="degrade-trajet" x1="0" x2="1">
                <stop offset="0" stopColor="#ffb547" />
                <stop offset="1" stopColor="#f2541b" />
              </linearGradient>
            </defs>
            {[200, 600, 1000].map((x, i) => (
              <circle key={x} cx={x} cy={[70, 150, 70][i]} r="7" className="fill-background stroke-orange" strokeWidth="3" />
            ))}
            <g id="avion">
              <circle r="22" className="fill-orange/20" />
              <path
                d="M-14 -2 L4 -2 L-4 -14 L1 -14 L12 -2 L18 -2 Q22 0 18 2 L12 2 L1 14 L-4 14 L4 2 L-14 2 L-18 7 L-21 7 L-18 0 L-21 -7 L-18 -7 Z"
                className="fill-orange"
              />
            </g>
          </svg>
          <div className="mt-6 grid grid-cols-3 gap-6">{steps.map((s, i) => <div key={s.key} className="h-full">{card(s.key, s.icon, i)}</div>)}</div>
        </div>
      </div>

      {/* Mobile / tablette : timeline verticale */}
      <div className="container-page lg:hidden">
        <SectionHeading eyebrow={t("eyebrow")} title={t("title")} />
        <div data-mobile className="relative mt-10 pl-12">
          <div className="absolute top-0 bottom-0 left-[19px] w-0.5 bg-border" aria-hidden />
          <div id="ligne-mobile" className="absolute top-0 bottom-0 left-[19px] w-0.5 origin-top bg-gradient-to-b from-amber to-orange" aria-hidden />
          <div id="avion-mobile" className="absolute left-[20px] flex size-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-orange text-night shadow-glow" aria-hidden>
            <Plane className="size-5 rotate-90" />
          </div>
          <ol className="grid gap-6">
            {steps.map((s, i) => (
              <li key={s.key}>{card(s.key, s.icon, i)}</li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
