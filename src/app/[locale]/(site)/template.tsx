"use client";

import { motion } from "framer-motion";

/**
 * Transition douce à chaque changement de page.
 * Uniquement opacité + translation : à y = 0, framer-motion remet `transform: none`,
 * ce qui préserve les éléments `position: fixed` et l'épinglage GSAP.
 */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
