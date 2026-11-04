import { siteConfig } from "@/config/site";

/** Échappe le texte saisi par les utilisateurs avant insertion dans un e-mail HTML. */
export function esc(s: string | null | undefined): string {
  return (s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/** Texte brut multi-lignes → paragraphes HTML échappés. */
export function paragraphs(s: string): string {
  return esc(s)
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px">${p.replace(/\n/g, "<br>")}</p>`)
    .join("");
}

/** Gabarit commun des e-mails : bandeau bleu nuit, contenu, bouton optionnel, pied de page. */
export function layout({ title, body, cta }: { title: string; body: string; cta?: { label: string; url: string } }) {
  const logo = `${siteConfig.url}/brand/logo.png`;
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(title)}</title></head>
<body style="margin:0;background:#f3f0ea;font-family:Inter,Segoe UI,Arial,sans-serif;color:#0d1a36">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td style="background:#0a1630;padding:22px 28px"><img src="${logo}" alt="${siteConfig.name}" width="150" style="display:block;height:auto"></td></tr>
<tr><td style="padding:30px 28px 10px">
<h1 style="font-size:22px;line-height:1.3;margin:0 0 18px;color:#0a1630">${esc(title)}</h1>
<div style="font-size:15px;line-height:1.6">${body}</div>
${cta ? `<p style="margin:26px 0 8px"><a href="${esc(cta.url)}" style="display:inline-block;background:#f7731f;color:#0a1630;font-weight:700;text-decoration:none;padding:13px 24px;border-radius:999px">${esc(cta.label)}</a></p>` : ""}
</td></tr>
<tr><td style="padding:22px 28px 28px;font-size:12px;color:#5a6378;border-top:1px solid #eee">
${siteConfig.name} — ${esc(siteConfig.slogan)}<br>WhatsApp : ${siteConfig.phoneDisplay} · ${siteConfig.phoneDisplay2}
</td></tr></table></td></tr></table></body></html>`;
}

/** Ligne « libellé : valeur » pour les récapitulatifs. */
export function row(label: string, value: string | null | undefined) {
  return value ? `<p style="margin:0 0 6px"><strong>${esc(label)} :</strong> ${esc(value)}</p>` : "";
}
