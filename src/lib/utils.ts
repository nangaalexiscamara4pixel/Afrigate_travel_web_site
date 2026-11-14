import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Contenu traduisible stocké en base (colonnes jsonb `{ fr, en }`). */
export type Localized = { fr: string; en?: string | null };

function luminance(hex: string) {
  const [r, g, b] = (hex.replace("#", "").match(/\w\w/g) ?? ["00", "00", "00"]).map((h) => {
    const c = parseInt(h, 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Variables CSS d'un pays : accent, texte lisible posé sur l'accent, et variante
 * « encre » assez foncée pour du texte/icône sur fond clair (ex. le jaune belge).
 */
export function countryAccentVars(accent: string): Record<string, string> {
  const light = luminance(accent) > 0.4;
  return {
    "--country-accent": accent,
    "--country-accent-fg": light ? "#0a1630" : "#ffffff",
    "--country-ink-light": light ? `color-mix(in oklab, ${accent}, black 55%)` : accent,
    "--country-ink-dark": light ? accent : `color-mix(in oklab, ${accent}, white 45%)`,
  };
}

/** Marqueur des textes provisoires saisis dans le seed et l'admin. */
export const TODO_MARK = "[À COMPLÉTER]";

/**
 * Un pays est « bientôt disponible » tant que son accroche ou sa présentation contient encore
 * le marqueur [À COMPLÉTER]. L'étiquette disparaît d'elle-même dès que ces textes sont remplis.
 */
export function isComingSoon(...texts: (string | null | undefined)[]) {
  return texts.some((x) => x?.includes(TODO_MARK));
}

export const COMING_SOON_TAGLINE = "Procédure bientôt disponible";

export function t(value: Localized | null | undefined, locale: string): string {
  if (!value) return "";
  return (value as Record<string, string | null | undefined>)[locale] || value.fr || "";
}
