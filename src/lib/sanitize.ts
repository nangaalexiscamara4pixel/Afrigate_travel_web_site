import sanitizeHtml from "sanitize-html";

/**
 * Assainit le HTML produit par l'éditeur de l'admin.
 * Appelé à l'enregistrement ET à l'affichage (défense en profondeur).
 */
export function cleanHtml(html: string | null | undefined): string {
  if (!html) return "";
  return sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "s", "a", "ul", "ol", "li", "h3", "h4", "blockquote", "hr", "code"],
    allowedAttributes: { a: ["href", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer nofollow", target: "_blank" }),
    },
  });
}

/** Texte brut (pour les métadonnées SEO et les données structurées). */
export function htmlToText(html: string | null | undefined): string {
  return sanitizeHtml(html ?? "", { allowedTags: [], allowedAttributes: {} }).replace(/\s+/g, " ").trim();
}
