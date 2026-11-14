import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import { demoCountries } from "@/config/countries";
import { COMING_SOON_TAGLINE, isComingSoon, t } from "@/lib/utils";
import { cleanHtml } from "@/lib/sanitize";
import { siteConfig } from "@/config/site";

/** Données prêtes à afficher (déjà traduites) pour l'accueil. */
export type HomeCountry = {
  slug: string;
  iso: string;
  name: string;
  tagline: string;
  accent: string;
  accentAlt: string | null;
  lat: number;
  lng: number;
  image: string | null;
  /** Procédure pas encore rédigée : étiquette « Bientôt ». */
  comingSoon: boolean;
};
export type HomeStat = { key: string; label: string; value: number; prefix: string; suffix: string };
export type HomeTestimonial = { id: string; author: string; detail: string; quote: string; photo: string | null; countryIso: string | null };
export type HomeFaq = { id: string; question: string; answer: string };
export type HomeContent = {
  countries: HomeCountry[];
  stats: HomeStat[];
  testimonials: HomeTestimonial[];
  faqs: HomeFaq[];
  isDemo: boolean;
};

const TODO = "[À COMPLÉTER]";

function demoContent(): HomeContent {
  return {
    isDemo: true,
    countries: demoCountries.map((c) => ({
      ...c,
      tagline: COMING_SOON_TAGLINE,
      image: null,
      comingSoon: true,
    })),
    stats: [
      { key: "candidates", label: "Candidats accompagnés", value: 0, prefix: "", suffix: "+" },
      { key: "success", label: "Taux de réussite", value: 0, prefix: "", suffix: "%" },
      { key: "countries", label: "Pays de destination", value: 9, prefix: "", suffix: "" },
    ],
    testimonials: [1, 2, 3].map((i) => ({
      id: `demo-${i}`,
      author: `${TODO} Prénom N.`,
      detail: `${TODO} Étudiant·e en …`,
      quote: `${TODO} Témoignage d'exemple n° ${i} — à remplacer par un vrai témoignage depuis l'espace admin.`,
      photo: null,
      countryIso: demoCountries[i - 1].iso,
    })),
    faqs: [
      { id: "demo-0", question: "Comment se déroule l'accompagnement ?", answer: "<p>L'accompagnement se fait en fonction des besoins de chaque candidat.</p><p>Avant la signature d'un contrat, le candidat a un entretien avec un membre de l'équipe Afrigate Travel afin d'analyser son profil. Il a tout le temps de poser ses questions sur la procédure avant de se décider et de signer un contrat avec l'agence.</p>" },
      { id: "demo-1", question: "Quels sont vos tarifs ?", answer: "<p>Les frais varient selon le pays de destination. Ils sont disponibles sur la page de chaque pays : vous y trouverez le détail des coûts (frais d'accompagnement, scolarité, logement, vie courante, visa…).</p>" },
      { id: "demo-2", question: "Combien de temps dure la procédure ?", answer: "<p>Une procédure dure en général <strong>4 à 5 mois</strong>, voire plus.</p><p>Sa durée dépend surtout de votre disponibilité et de votre niveau de préparation sur tous les plans : documentation, financement, etc.</p>" },
    ],
  };
}

/**
 * Contenu de l'accueil. Lu avec la clé publique (anon) : la RLS ne renvoie que le contenu
 * publié. Sans Supabase configuré, renvoie les données de démonstration.
 */
export const getHomeContent = cache(async (locale: string): Promise<HomeContent> => {
  if (!isSupabaseConfigured) return demoContent();

  const supabase = createPublicClient();
  const [countries, stats, testimonials, faqs] = await Promise.all([
    supabase.from("countries").select("*").eq("is_active", true).order("sort_order"),
    supabase.from("site_stats").select("*").eq("is_visible", true).order("sort_order"),
    supabase.from("testimonials").select("*").eq("is_published", true).order("sort_order"),
    supabase.from("faqs").select("*").eq("is_published", true).order("sort_order"),
  ]);
  if (countries.error) {
    console.error("Lecture des pays impossible, données de démo utilisées :", countries.error.message);
    return demoContent();
  }

  const isoById = new Map(countries.data.map((c) => [c.id, c.iso_code]));
  return {
    isDemo: false,
    countries: countries.data.map((c) => ({
      slug: c.slug,
      iso: c.iso_code,
      name: t(c.name, locale),
      comingSoon: isComingSoon(t(c.tagline, locale), t(c.intro, locale)),
      tagline: isComingSoon(t(c.tagline, locale), t(c.intro, locale)) ? COMING_SOON_TAGLINE : t(c.tagline, locale),
      accent: c.accent_color,
      accentAlt: c.accent_color_alt,
      lat: c.latitude ?? 0,
      lng: c.longitude ?? 0,
      image: c.card_image_url,
    })),
    stats: (stats.data ?? []).map((s) => ({
      key: s.key,
      label: t(s.label, locale),
      value: s.value,
      prefix: s.prefix,
      suffix: s.suffix,
    })),
    // Les témoignages d'exemple ([À COMPLÉTER]) ne sont jamais montrés au public
    testimonials: (testimonials.data ?? []).filter((x) => !isComingSoon(x.author_name, t(x.quote, locale))).map((x) => ({
      id: x.id,
      author: x.author_name,
      detail: t(x.author_detail, locale),
      quote: t(x.quote, locale),
      photo: x.photo_url,
      countryIso: x.country_id ? (isoById.get(x.country_id) ?? null) : null,
    })),
    faqs: (faqs.data ?? []).map((f) => ({ id: f.id, question: t(f.question, locale), answer: cleanHtml(t(f.answer, locale)) })),
  };
});

export type PublicSettings = {
  /** Numéro principal (affichage + WhatsApp). */
  phone: string;
  whatsapp: string;
  /** Tous les numéros, le principal en premier. */
  phones: { display: string; whatsapp: string }[];
  email: string | null;
  address: string | null;
  hours: string | null;
  social: Partial<Record<"facebook" | "instagram" | "tiktok" | "linkedin", string>>;
};

/** Coordonnées et réseaux modifiables dans l'admin (Réglages), avec valeurs par défaut. */
export const getPublicSettings = cache(async (): Promise<PublicSettings> => {
  const fallback: PublicSettings = {
    phone: siteConfig.phoneDisplay,
    whatsapp: siteConfig.whatsappNumber,
    phones: [
      { display: siteConfig.phoneDisplay, whatsapp: siteConfig.whatsappNumber },
      { display: siteConfig.phoneDisplay2, whatsapp: siteConfig.whatsappNumber2 },
    ],
    email: null,
    address: siteConfig.address,
    hours: null,
    social: {},
  };
  if (!isSupabaseConfigured) return fallback;
  const { data } = await createPublicClient().from("site_settings").select("key, value").in("key", ["contact", "social"]);
  const contact = (data?.find((s) => s.key === "contact")?.value ?? {}) as Record<string, string>;
  const social = (data?.find((s) => s.key === "social")?.value ?? {}) as Record<string, string>;
  const real = (v?: string) => (v && !v.startsWith("[") ? v : null);
  const phone = real(contact.phone) ?? fallback.phone;
  const whatsapp = real(contact.whatsapp) ?? fallback.whatsapp;
  const phone2 = real(contact.phone2);
  return {
    phone,
    whatsapp,
    phones: [{ display: phone, whatsapp }, ...(phone2 ? [{ display: phone2, whatsapp: real(contact.whatsapp2) ?? phone2.replace(/D/g, "") }] : [])],
    email: real(contact.email),
    address: real(contact.address) ?? fallback.address,
    hours: real(contact.hours),
    social: Object.fromEntries(Object.entries(social).filter(([, v]) => v)) as PublicSettings["social"],
  };
});
