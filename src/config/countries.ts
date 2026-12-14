/**
 * Données de démonstration des pays (les 9 du seed SQL, plus la Suisse ajoutée ensuite).
 * Utilisées uniquement tant que Supabase n'est pas branché : la source de vérité
 * est la table `countries`, éditable depuis l'admin.
 */
export type CountryPreview = {
  slug: string;
  iso: string;
  name: string;
  accent: string;
  accentAlt: string | null;
  lat: number;
  lng: number;
};

export const demoCountries: CountryPreview[] = [
  { slug: "france", iso: "FR", name: "France", accent: "#0055A4", accentAlt: "#EF4135", lat: 48.8566, lng: 2.3522 },
  { slug: "belgique", iso: "BE", name: "Belgique", accent: "#FDDA24", accentAlt: "#EF3340", lat: 50.8503, lng: 4.3517 },
  { slug: "luxembourg", iso: "LU", name: "Luxembourg", accent: "#00A1DE", accentAlt: "#EF3340", lat: 49.6116, lng: 6.1319 },
  { slug: "roumanie", iso: "RO", name: "Roumanie", accent: "#002B7F", accentAlt: "#FCD116", lat: 44.4268, lng: 26.1025 },
  { slug: "pologne", iso: "PL", name: "Pologne", accent: "#DC143C", accentAlt: null, lat: 52.2297, lng: 21.0122 },
  { slug: "hongrie", iso: "HU", name: "Hongrie", accent: "#477050", accentAlt: "#CE2939", lat: 47.4979, lng: 19.0402 },
  { slug: "russie", iso: "RU", name: "Russie", accent: "#0039A6", accentAlt: "#D52B1E", lat: 55.7558, lng: 37.6173 },
  { slug: "bielorussie", iso: "BY", name: "Biélorussie", accent: "#C8313E", accentAlt: "#4AA657", lat: 53.9006, lng: 27.559 },
  { slug: "suisse", iso: "CH", name: "Suisse", accent: "#D52B1E", accentAlt: null, lat: 46.948, lng: 7.4474 },
  { slug: "chine", iso: "CN", name: "Chine", accent: "#DE2910", accentAlt: "#FFDE00", lat: 39.9042, lng: 116.4074 },
];
