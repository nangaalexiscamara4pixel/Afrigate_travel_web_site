"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { checkRateLimit, clientFingerprint } from "@/lib/anti-spam";
import { sendEmail } from "@/lib/email/send";
import { layout } from "@/lib/email/templates";
import { siteConfig } from "@/config/site";

export type FormState = { error?: string; success?: string } | undefined;

const safeNext = (v: FormDataEntryValue | null) => {
  const s = typeof v === "string" ? v : "";
  return s.startsWith("/") && !s.startsWith("//") ? s : "";
};

export async function signIn(_: FormState, form: FormData): Promise<FormState> {
  if (!isSupabaseConfigured) return { error: "Supabase n'est pas encore configuré (voir README)." };
  const parsed = z
    .object({ email: z.email(), password: z.string().min(1) })
    .safeParse({ email: form.get("email"), password: form.get("password") });
  if (!parsed.success) return { error: "E-mail ou mot de passe invalide." };

  const { ipHash } = await clientFingerprint();
  if (!(await checkRateLimit(`login:${ipHash}`, [{ max: 10, windowMinutes: 15 }]))) {
    return { error: "Trop de tentatives. Réessayez dans quelques minutes." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error || !data.user) return { error: "E-mail ou mot de passe incorrect." };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).single();
  const next = safeNext(form.get("suite"));
  const home = profile?.role === "client" ? "/espace-client" : "/admin";
  redirect(next && next.startsWith(home) ? next : home);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/connexion");
}

/**
 * Mot de passe oublié : le lien est généré côté serveur puis envoyé par notre propre
 * e-mail (Resend), sans dépendre des modèles d'e-mail Supabase. La réponse est
 * identique que le compte existe ou non (pas de divulgation).
 */
export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const email = z.email().safeParse(form.get("email"));
  const neutral = { success: "Si un compte existe pour cette adresse, un e-mail vient d'être envoyé." };
  if (!email.success) return { error: "Adresse e-mail invalide." };
  if (!isSupabaseConfigured) return { error: "Supabase n'est pas encore configuré." };

  const { ipHash } = await clientFingerprint();
  if (!(await checkRateLimit(`reset:${ipHash}`, [{ max: 3, windowMinutes: 30 }]))) return neutral;

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.generateLink({ type: "recovery", email: email.data });
  if (error || !data.properties?.hashed_token) return neutral;

  const url = `${siteConfig.url}/auth/confirm?token_hash=${data.properties.hashed_token}&type=recovery&next=/definir-mot-de-passe`;
  await sendEmail({
    to: email.data,
    subject: "Réinitialisation de votre mot de passe — AFRIGATE TRAVEL",
    html: layout({
      title: "Réinitialiser votre mot de passe",
      body: `<p style="margin:0 0 14px">Vous avez demandé à réinitialiser votre mot de passe. Le lien ci-dessous est valable pendant une durée limitée.</p><p style="margin:0">Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet e-mail.</p>`,
      cta: { label: "Choisir un nouveau mot de passe", url },
    }),
  });
  return neutral;
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const parsed = z
    .object({ password: z.string().min(10, "10 caractères minimum"), confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "Les deux mots de passe ne correspondent pas" })
    .safeParse({ password: form.get("password"), confirm: form.get("confirm") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return { error: "Lien expiré. Demandez un nouveau lien depuis la page de connexion." };
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "Impossible de mettre à jour le mot de passe : " + error.message };

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", auth.user.id).single();
  redirect(profile?.role === "client" ? "/espace-client" : "/admin");
}
