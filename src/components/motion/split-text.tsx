"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { cn } from "@/lib/utils";

const container: Variants = {
  hidden: {},
  visible: (delay: number) => ({ transition: { staggerChildren: 0.028, delayChildren: delay } }),
};
const letter: Variants = {
  hidden: { y: "110%", opacity: 0, rotate: 6 },
  visible: { y: "0%", opacity: 1, rotate: 0, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] } },
};

function mixHex(a: string, b: string, t: number) {
  const pa = a.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  const pb = b.match(/\w\w/g)!.map((h) => parseInt(h, 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(" ")})`;
}

/**
 * Texte révélé lettre par lettre. Le texte complet reste lisible par les lecteurs
 * d'écran et les moteurs de recherche (aria-label + lettres masquées à l'accessibilité).
 */
export function SplitText({
  text,
  className,
  letterClassName,
  delay = 0.1,
  gradient,
}: {
  text: string;
  className?: string;
  letterClassName?: string;
  delay?: number;
  /** Dégradé appliqué lettre par lettre (couleurs hexadécimales). */
  gradient?: [string, string];
}) {
  const reduce = useReducedMotion();
  if (reduce)
    return (
      <span className={cn(className, gradient && "text-gradient-brand")}>
        {text}
      </span>
    );

  const words = text.split(" ");
  const total = Math.max(1, text.replace(/ /g, "").length - 1);
  let n = 0;
  return (
    <motion.span
      className={cn("inline", className)}
      aria-label={text}
      role="text"
      initial="hidden"
      animate="visible"
      variants={container}
      custom={delay}
    >
      {words.map((word, wi) => (
        <span key={wi} aria-hidden className="inline-block overflow-hidden pb-[0.12em] align-bottom whitespace-nowrap">
          {Array.from(word).map((ch, ci) => {
            const color = gradient ? mixHex(gradient[0], gradient[1], n++ / total) : undefined;
            return (
              <motion.span
                key={ci}
                variants={letter}
                style={{ color }}
                className={cn("inline-block origin-bottom-left", letterClassName)}
              >
                {ch}
              </motion.span>
            );
          })}
          {wi < words.length - 1 && <span className="inline-block">&nbsp;</span>}
        </span>
      ))}
    </motion.span>
  );
}
