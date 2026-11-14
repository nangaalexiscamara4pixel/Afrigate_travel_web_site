import "server-only";
import { cache } from "react";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import { demoCountries } from "@/config/countries";
import { cleanHtml } from "@/lib/sanitize";
import { COMING_SOON_TAGLINE, isComingSoon, t } from "@/lib/utils";
import type { ProcedureKind, SectionKind } from "@/types/database";

export type CountryStep = { id: string; title: string; description: string; duration: string };
export type CountryDocument = { id: string; name: string; description: string; mandatory: boolean; procedure: ProcedureKind };
export type CountryBlock = {
  id: string;
  kind: SectionKind;
  title: string;
  body: string;
  /** Étapes rattachées (sections « admission » et « visa »). */
  steps?: CountryStep[];
  /** Numéro de la première étape : la numérotation continue de l'admission au visa. */
  stepStart?: number;
  /** Pièces rattachées (section « documents »). */
  documents?: CountryDocument[];
};
export type CountryPageData = {
  slug: string;
  iso: string;
  name: string;
  tagline: string;
  intro: string;
  heroImage: string | null;
  accent: string;
  accentAlt: string | null;
  seoTitle: string;
  seoDescription: string;
  blocks: CountryBlock[];
  /** Procédure pas encore rédigée : la page affiche « bientôt disponible » au lieu du contenu provisoire. */
  comingSoon: boolean;
  faqs: { id: string; question: string; answer: string }[];
};

const DEFAULT_TITLES: Partial<Record<SectionKind, string>> = {
  admission: "Procédure d'admission",
  visa: "Procédure de visa",
  documents: "Documents requis",
};

/**
 * Assemble les blocs de la page dans l'ordre défini dans l'admin. Si des étapes ou des
 * documents existent sans section correspondante, un bloc est ajouté automatiquement :
 * aucun contenu saisi n'est jamais masqué.
 */
function assembleBlocks(
  sections: Omit<CountryBlock, "steps" | "documents">[],
  steps: Record<"admission" | "visa", CountryStep[]>,
  documents: CountryDocument[],
): CountryBlock[] {
  const blocks: CountryBlock[] = sections.map((s) => ({ ...s }));
  const ensure = (kind: "admission" | "visa" | "documents", hasData: boolean) => {
    if (!hasData || blocks.some((b) => b.kind === kind)) return;
    const afterWhy = blocks.findIndex((b) => b.kind === "why") + 1;
    const insertAt = kind === "admission" ? afterWhy : blocks.length;
    blocks.splice(insertAt, 0, { id: `auto-${kind}`, kind, title: DEFAULT_TITLES[kind]!, body: "" });
  };
  ensure("admission", steps.admission.length > 0);
  ensure("visa", steps.visa.length > 0);
  ensure("documents", documents.length > 0);
  let next = 1;
  return blocks.map((b) =>
    b.kind === "admission" || b.kind === "visa"
      ? { ...b, steps: steps[b.kind], stepStart: (next += steps[b.kind].length) - steps[b.kind].length }
      : b.kind === "documents"
        ? { ...b, documents }
        : b,
  );
}

function demoCountry(slug: string): CountryPageData | null {
  const c = demoCountries.find((x) => x.slug === slug);
  if (!c) return null;
  const todo = "[À COMPLÉTER]";
  const en = slug === "luxembourg" ? `au ${c.name}` : `en ${c.name}`;
  const mkSteps = (label: string): CountryStep[] =>
    [1, 2, 3].map((i) => ({
      id: `${label}-${i}`,
      title: `${todo} Étape ${label} ${i}`,
      description: `<p>${todo} Description de l'étape.</p>`,
      duration: `${todo} Durée`,
    }));
  const documents: CountryDocument[] = [1, 2, 3].map((i) => ({
    id: `doc-${i}`,
    name: `${todo} Document ${i}`,
    description: `${todo} Précisions (format, traduction, légalisation…)`,
    mandatory: true,
    procedure: i < 3 ? "admission" : "visa",
  }));
  const sections = [
    { id: "why", kind: "why" as const, title: `Pourquoi étudier ${en} ?`, body: `<p>${todo} Atouts du pays pour les étudiants.</p>` },
    { id: "adm", kind: "admission" as const, title: "Procédure d'admission", body: `<p>${todo} Présentation de la procédure d'admission.</p>` },
    { id: "visa", kind: "visa" as const, title: "Procédure de visa", body: `<p>${todo} Présentation de la procédure de visa.</p>` },
    { id: "docs", kind: "documents" as const, title: "Documents requis", body: `<p>${todo} Précisions générales sur les documents.</p>` },
    { id: "time", kind: "timeline" as const, title: "Calendrier et délais", body: `<p>${todo} Périodes de candidature, rentrées, délais de traitement.</p>` },
    { id: "cost", kind: "costs" as const, title: "Coûts estimés", body: `<p>${todo} Frais de scolarité, logement, vie courante, frais de visa.</p>` },
  ];
  return {
    slug: c.slug,
    iso: c.iso,
    name: c.name,
    tagline: COMING_SOON_TAGLINE,
    comingSoon: true,
    intro: `<p>${todo} Présentation des études ${en}.</p>`,
    heroImage: null,
    accent: c.accent,
    accentAlt: c.accentAlt,
    seoTitle: `Étudier ${en}`,
    seoDescription: `Admission et visa pour étudier ${en} avec AFRIGATE TRAVEL.`,
    blocks: assembleBlocks(sections, { admission: mkSteps("d'admission"), visa: mkSteps("de visa") }, documents),
    faqs: [1, 2].map((i) => ({
      id: `faq-${i}`,
      question: `${todo} Question fréquente n° ${i} sur les études ${en} ?`,
      answer: `<p>${todo} Réponse.</p>`,
    })),
  };
}

/** Données complètes d'une page pays, ou null si le pays n'existe pas / est désactivé. */
export const getCountryPage = cache(async (slug: string, locale: string): Promise<CountryPageData | null> => {
  if (!isSupabaseConfigured) return demoCountry(slug);

  const supabase = createPublicClient();
  const { data: c } = await supabase.from("countries").select("*").eq("slug", slug).eq("is_active", true).maybeSingle();
  if (!c) return null;

  const [sections, steps, docs, faqs] = await Promise.all([
    supabase.from("country_sections").select("*").eq("country_id", c.id).eq("is_visible", true).order("sort_order"),
    supabase.from("procedure_steps").select("*").eq("country_id", c.id).order("sort_order"),
    supabase.from("required_documents").select("*").eq("country_id", c.id).order("sort_order"),
    supabase.from("country_faqs").select("*").eq("country_id", c.id).eq("is_published", true).order("sort_order"),
  ]);

  const toStep = (s: NonNullable<typeof steps.data>[number]): CountryStep => ({
    id: s.id,
    title: t(s.title, locale),
    description: cleanHtml(t(s.description, locale)),
    duration: t(s.duration_label, locale),
  });

  return {
    slug: c.slug,
    iso: c.iso_code,
    name: t(c.name, locale),
    comingSoon: isComingSoon(t(c.tagline, locale), t(c.intro, locale)),
    tagline: isComingSoon(t(c.tagline, locale), t(c.intro, locale)) ? COMING_SOON_TAGLINE : t(c.tagline, locale),
    intro: cleanHtml(t(c.intro, locale)),
    heroImage: c.hero_image_url,
    accent: c.accent_color,
    accentAlt: c.accent_color_alt,
    seoTitle: t(c.seo_title, locale) || `Étudier — ${t(c.name, locale)}`,
    seoDescription: t(c.seo_description, locale),
    blocks: assembleBlocks(
      (sections.data ?? []).map((s) => ({
        id: s.id,
        kind: s.kind,
        title: t(s.title, locale),
        body: cleanHtml(t(s.body, locale)),
      })),
      {
        admission: (steps.data ?? []).filter((s) => s.procedure === "admission").map(toStep),
        visa: (steps.data ?? []).filter((s) => s.procedure === "visa").map(toStep),
      },
      (docs.data ?? []).map((d) => ({
        id: d.id,
        name: t(d.name, locale),
        description: t(d.description, locale),
        mandatory: d.is_mandatory,
        procedure: d.procedure,
      })),
    ),
    faqs: (faqs.data ?? []).map((f) => ({ id: f.id, question: t(f.question, locale), answer: cleanHtml(t(f.answer, locale)) })),
  };
});

/** Slugs des pays actifs (pré-génération des pages et sitemap). */
export async function getCountrySlugs(): Promise<string[]> {
  if (!isSupabaseConfigured) return demoCountries.map((c) => c.slug);
  const { data } = await createPublicClient().from("countries").select("slug").eq("is_active", true);
  return (data ?? []).map((c) => c.slug);
}
