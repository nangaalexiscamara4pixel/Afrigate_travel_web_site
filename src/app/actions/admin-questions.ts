"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/email/send";
import { layout, paragraphs } from "@/lib/email/templates";
import { isCloudApiEnabled, sendViaCloudApi } from "@/lib/whatsapp";
import { siteConfig } from "@/config/site";
import type { QuestionStatus } from "@/types/database";

export type ReplyState = { error?: string; success?: string } | undefined;

const replySchema = z.object({ questionId: z.uuid(), body: z.string().trim().min(2, "Écrivez une réponse").max(10000) });

async function loadQuestion(id: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("questions").select("*").eq("id", id).single();
  return { supabase, question: data };
}

/** Réponse par e-mail : envoi via Resend + historique + statut « répondue ». */
export async function replyByEmail(_: ReplyState, form: FormData): Promise<ReplyState> {
  const me = await assertStaff();
  const parsed = replySchema.safeParse({ questionId: form.get("questionId"), body: form.get("body") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, question } = await loadQuestion(parsed.data.questionId);
  if (!question) return { error: "Question introuvable" };

  const sent = await sendEmail({
    to: question.email,
    replyTo: process.env.ADMIN_NOTIFICATION_EMAIL || undefined,
    subject: "Réponse à votre question — AFRIGATE TRAVEL",
    html: layout({
      title: `Bonjour ${question.full_name.split(" ")[0]},`,
      body:
        paragraphs(parsed.data.body) +
        `<div style="margin-top:20px;background:#f6f3ee;border-radius:12px;padding:12px 16px;color:#5a6378;font-size:13px"><strong>Votre question :</strong>${paragraphs(question.message)}</div>`,
      cta: { label: "Réserver un appel avec un conseiller", url: `${siteConfig.url}/rendez-vous` },
    }),
  });
  if (!sent.ok && sent.error !== "resend_not_configured") return { error: "L'e-mail n'a pas pu être envoyé : " + sent.error };

  await supabase.from("question_replies").insert({
    question_id: question.id,
    channel: "email",
    body: parsed.data.body,
    sent_by: me.id,
    provider: "resend",
    provider_message_id: sent.id ?? null,
    delivery_status: sent.ok ? "sent" : "not_sent_dev",
  });
  await supabase.from("questions").update({ status: "answered" }).eq("id", question.id);
  revalidatePath("/admin/questions");
  return { success: sent.ok ? "Réponse envoyée par e-mail." : "Réponse enregistrée (Resend non configuré : e-mail non envoyé)." };
}

/**
 * Réponse WhatsApp : le lien wa.me est ouvert côté navigateur par le conseiller ;
 * cette action enregistre la réponse et passe la question en « répondue ».
 * Si l'API WhatsApp Business est configurée, `direct` envoie le message sans ouvrir WhatsApp.
 */
export async function logWhatsAppReply(questionId: string, body: string, direct = false): Promise<ReplyState> {
  const me = await assertStaff();
  const parsed = replySchema.safeParse({ questionId, body });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { supabase, question } = await loadQuestion(questionId);
  if (!question?.whatsapp) return { error: "Aucun numéro WhatsApp pour ce candidat" };

  let provider = "wa_link";
  let providerId: string | null = null;
  if (direct && isCloudApiEnabled()) {
    const res = await sendViaCloudApi(question.whatsapp, parsed.data.body);
    if (!res.ok) return { error: "Envoi WhatsApp impossible : " + res.error };
    provider = "wa_cloud_api";
    providerId = res.id ?? null;
  }
  await supabase.from("question_replies").insert({
    question_id: questionId,
    channel: "whatsapp",
    body: parsed.data.body,
    sent_by: me.id,
    provider,
    provider_message_id: providerId,
  });
  await supabase.from("questions").update({ status: "answered" }).eq("id", questionId);
  revalidatePath("/admin/questions");
  return { success: direct ? "Message WhatsApp envoyé." : "Réponse WhatsApp enregistrée." };
}

export async function setQuestionStatus(questionId: string, status: QuestionStatus) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from("questions").update({ status }).eq("id", questionId);
  revalidatePath("/admin/questions");
}

export async function deleteQuestion(questionId: string) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from("questions").delete().eq("id", questionId);
  revalidatePath("/admin/questions");
}
