"use server";

import { questionSchema, toE164, type QuestionInput } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit, clientFingerprint, verifyTurnstile } from "@/lib/anti-spam";
import { adminEmail, sendEmail } from "@/lib/email/send";
import { esc, layout, paragraphs, row } from "@/lib/email/templates";
import { siteConfig } from "@/config/site";
import { studyLevels } from "@/config/dial-codes";

export type ActionResult = { ok: true } | { ok: false; error: string; fieldErrors?: Record<string, string> };

export async function submitQuestion(input: QuestionInput): Promise<ActionResult> {
  const parsed = questionSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] ??= issue.message;
    return { ok: false, error: "Certains champs sont à corriger.", fieldErrors };
  }
  const v = parsed.data;

  // Pot de miel rempli : on fait comme si tout allait bien, sans rien enregistrer
  if (v.website) return { ok: true };

  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, error: "Le formulaire n'est pas encore relié à la base de données. Écrivez-nous sur WhatsApp en attendant." };
  }

  const { ipHash, userAgent } = await clientFingerprint();
  const allowed = await checkRateLimit(`question:${ipHash}`, [
    { max: 3, windowMinutes: 10 },
    { max: 10, windowMinutes: 24 * 60 },
  ]);
  if (!allowed) return { ok: false, error: "Trop de demandes envoyées. Merci de réessayer un peu plus tard." };
  if (!(await verifyTurnstile(v.turnstileToken))) return { ok: false, error: "Vérification anti-robot échouée. Rechargez la page." };

  const db = createAdminClient();
  const { data: country } = v.country
    ? await db.from("countries").select("id, name").eq("slug", v.country).maybeSingle()
    : { data: null };
  const whatsapp = v.whatsapp ? toE164(v.dialCode, v.whatsapp) : null;

  const { data: question, error } = await db
    .from("questions")
    .insert({
      full_name: v.fullName,
      email: v.email,
      whatsapp,
      country_id: country?.id ?? null,
      study_level: v.studyLevel || null,
      message: v.message,
      preferred_channel: v.channel,
      consent_at: new Date().toISOString(),
      ip_hash: ipHash,
      user_agent: userAgent,
    })
    .select("id")
    .single();
  if (error || !question) {
    console.error("Enregistrement de la question :", error?.message);
    return { ok: false, error: "Une erreur est survenue. Réessayez ou écrivez-nous sur WhatsApp." };
  }

  const countryName = country?.name?.fr ?? "Non précisé";
  const level = studyLevels.find((l) => l.value === v.studyLevel)?.label;
  const channel = v.channel === "whatsapp" ? "WhatsApp" : "E-mail";

  const to = adminEmail();
  await Promise.all([
    to &&
      sendEmail({
        to,
        replyTo: v.email,
        subject: `Nouvelle question — ${v.fullName} (${countryName})`,
        html: layout({
          title: "Nouvelle question d'un candidat",
          body:
            row("Nom", v.fullName) +
            row("E-mail", v.email) +
            row("WhatsApp", whatsapp) +
            row("Destination", countryName) +
            row("Niveau d'études", level) +
            row("Réponse souhaitée par", channel) +
            `<hr style="border:0;border-top:1px solid #eee;margin:16px 0">${paragraphs(v.message)}`,
          cta: { label: "Répondre depuis l'admin", url: `${siteConfig.url}/admin/questions/${question.id}` },
        }),
      }),
    sendEmail({
      to: v.email,
      subject: "Nous avons bien reçu votre question — AFRIGATE TRAVEL",
      html: layout({
        title: `Merci ${esc(v.fullName.split(" ")[0])} !`,
        body:
          `<p style="margin:0 0 14px">Nous avons bien reçu votre question et un conseiller vous répondra très bientôt par <strong>${channel}</strong>.</p>` +
          `<p style="margin:0 0 14px">Vous pouvez aussi réserver un appel avec un conseiller pour en parler de vive voix.</p>` +
          `<div style="background:#f6f3ee;border-radius:12px;padding:14px 16px;color:#5a6378">${paragraphs(v.message)}</div>`,
        cta: { label: "Réserver un appel", url: `${siteConfig.url}/rendez-vous` },
      }),
    }),
  ]);

  return { ok: true };
}
