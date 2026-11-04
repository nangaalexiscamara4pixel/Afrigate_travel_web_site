import "server-only";
import { whatsappLink } from "@/config/site";

/**
 * Réponses WhatsApp.
 * - Aujourd'hui : lien wa.me ouvert par le conseiller (message pré-rempli).
 * - Plus tard : envoi direct via l'API WhatsApp Business (Meta Cloud API) dès que
 *   WHATSAPP_CLOUD_API_TOKEN et WHATSAPP_PHONE_NUMBER_ID sont renseignés.
 *   Attention : hors fenêtre de 24 h après le dernier message du candidat, Meta impose
 *   un « modèle de message » approuvé (template) au lieu d'un texte libre.
 */
export function isCloudApiEnabled() {
  return Boolean(process.env.WHATSAPP_CLOUD_API_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);
}

export function buildReplyLink(toE164: string, message: string) {
  return whatsappLink(message, toE164);
}

export async function sendViaCloudApi(toE164: string, message: string): Promise<{ ok: boolean; id?: string; error?: string }> {
  if (!isCloudApiEnabled()) return { ok: false, error: "cloud_api_not_configured" };
  const res = await fetch(`https://graph.facebook.com/v21.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${process.env.WHATSAPP_CLOUD_API_TOKEN}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to: toE164.replace(/\D/g, ""),
      type: "text",
      text: { body: message, preview_url: false },
    }),
  });
  const json = (await res.json().catch(() => ({}))) as { messages?: { id: string }[]; error?: { message: string } };
  if (!res.ok) return { ok: false, error: json.error?.message ?? `HTTP ${res.status}` };
  return { ok: true, id: json.messages?.[0]?.id };
}
