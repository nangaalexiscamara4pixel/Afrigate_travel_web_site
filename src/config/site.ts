export const siteConfig = {
  name: "AFRIGATE TRAVEL",
  slogan: "Votre voyage, notre mission",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  /** Numéro WhatsApp principal, au format international sans « + » (Roumanie : 40). */
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "40757256574",
  phoneDisplay: "+40 757 256 574",
  /** Second numéro (Guinée). Les deux sont modifiables dans Admin → Réglages. */
  phoneDisplay2: "+224 610 32 44 03",
  whatsappNumber2: "224610324403",
  /** Partenaire local à Conakry. */
  address: "Notre partenaire YL Group Consulting Voyage, à la T8 (Conakry, Guinée)",
  /** Point de départ des arcs du globe : Conakry. */
  origin: { label: "Conakry", latitude: 9.6412, longitude: -13.5784 },
} as const;

/** Lien wa.me avec message pré-rempli. */
export function whatsappLink(message?: string, number: string = siteConfig.whatsappNumber) {
  const n = number.replace(/\D/g, "");
  return `https://wa.me/${n}${message ? `?text=${encodeURIComponent(message)}` : ""}`;
}
