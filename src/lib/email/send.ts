import "server-only";
import { Resend } from "resend";

export type EmailAttachment = { filename: string; content: string; contentType?: string };
export type EmailMessage = {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  attachments?: EmailAttachment[];
};

let client: Resend | null = null;

/**
 * Envoie un e-mail via Resend. Sans RESEND_API_KEY (développement), l'e-mail est
 * seulement journalisé dans la console. Ne lève jamais d'exception : renvoie { ok, id }.
 */
export async function sendEmail(msg: EmailMessage): Promise<{ ok: boolean; id?: string; error?: string }> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "AFRIGATE TRAVEL <onboarding@resend.dev>";
  if (!key) {
    console.info(`[e-mail non envoyé — RESEND_API_KEY absente] À : ${msg.to} — ${msg.subject}`);
    return { ok: false, error: "resend_not_configured" };
  }
  try {
    client ??= new Resend(key);
    const { data, error } = await client.emails.send({
      from,
      to: msg.to,
      subject: msg.subject,
      html: msg.html,
      text: msg.text,
      replyTo: msg.replyTo,
      attachments: msg.attachments?.map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.content).toString("base64"),
        contentType: a.contentType,
      })),
    });
    if (error) {
      console.error("Resend :", error.message);
      return { ok: false, error: error.message };
    }
    return { ok: true, id: data?.id };
  } catch (e) {
    console.error("Envoi d'e-mail impossible :", e);
    return { ok: false, error: "send_failed" };
  }
}

export const adminEmail = () => process.env.ADMIN_NOTIFICATION_EMAIL || undefined;
