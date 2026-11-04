import { defineRouting } from "next-intl/routing";

/**
 * Langues du site. Le français est servi sans préfixe (/pays/france),
 * les autres langues avec préfixe (/en/pays/france).
 * Pour activer l'anglais : ajouter "en" ci-dessous et compléter messages/en.json.
 */
export const routing = defineRouting({
  locales: ["fr"],
  defaultLocale: "fr",
  localePrefix: "as-needed",
});

export type Locale = (typeof routing.locales)[number];
