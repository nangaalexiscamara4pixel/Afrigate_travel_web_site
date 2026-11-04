"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { assertStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { notifyClient } from "@/lib/notify";
import { sendEmail } from "@/lib/email/send";
import { esc, layout } from "@/lib/email/templates";
import { EXT, MAX_AGENCY_FILE, MAX_CLIENT_FILE, isAllowedMime, safeName } from "@/lib/files";
import { siteConfig } from "@/config/site";
import type { AgencyFileKind, AppRole, DocumentStatus, StepStatus } from "@/types/database";

export type AdminState = { error?: string; success?: string } | undefined;

/** Envoie l'invitation (lien pour choisir son mot de passe) avec notre propre e-mail. */
async function sendInvite(email: string, fullName: string, role: AppRole) {
  const admin = createAdminClient();
  let link = await admin.auth.admin.generateLink({
    type: "invite",
    email,
    options: { data: { full_name: fullName } },
  });
  // compte déjà existant : on envoie un lien de (ré)initialisation du mot de passe
  if (link.error) link = await admin.auth.admin.generateLink({ type: "recovery", email });
  if (link.error || !link.data.user) throw new Error(link.error?.message ?? "Création du compte impossible");

  const type = link.data.properties.verification_type ?? "invite";
  const url = `${siteConfig.url}/auth/confirm?token_hash=${link.data.properties.hashed_token}&type=${type}&next=/definir-mot-de-passe`;
  const staff = role !== "client";
  await sendEmail({
    to: email,
    subject: staff ? "Votre accès à l'espace administrateur AFRIGATE TRAVEL" : "Bienvenue dans votre espace AFRIGATE TRAVEL",
    html: layout({
      title: `Bienvenue ${esc(fullName.split(" ")[0])} !`,
      body: staff
        ? `<p style="margin:0 0 14px">Un accès à l'espace administrateur d'AFRIGATE TRAVEL vient de vous être créé.</p><p style="margin:0">Choisissez votre mot de passe pour vous connecter.</p>`
        : `<p style="margin:0 0 14px">Votre espace personnel AFRIGATE TRAVEL est prêt. Vous pourrez y suivre l'avancement de votre dossier, déposer vos documents et échanger avec votre conseiller.</p><p style="margin:0">Pour commencer, choisissez votre mot de passe :</p>`,
      cta: { label: "Choisir mon mot de passe", url },
    }),
  });
  return link.data.user.id;
}

// --- Création d'un candidat + dossier ---------------------------------------------

const clientSchema = z.object({
  full_name: z.string().trim().min(2, "Nom requis"),
  email: z.email("E-mail invalide"),
  phone: z.string().trim().max(30).optional(),
  country_id: z.uuid("Choisissez un pays"),
  institution: z.string().trim().max(200).optional(),
  program: z.string().trim().max(200).optional(),
  intake: z.string().trim().max(60).optional(),
  contract_signed_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).optional(),
});

export async function createClientDossier(_: AdminState, form: FormData): Promise<AdminState> {
  const me = await assertStaff();
  const parsed = clientSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;
  const admin = createAdminClient();

  const { data: existing } = await admin.from("profiles").select("id, role").eq("email", v.email).maybeSingle();
  if (existing && existing.role !== "client") return { error: "Cet e-mail appartient à un membre de l'équipe." };

  let clientId = existing?.id;
  try {
    if (!clientId) clientId = await sendInvite(v.email, v.full_name, "client");
  } catch (e) {
    return { error: (e as Error).message };
  }
  await admin.from("profiles").update({ full_name: v.full_name, phone: v.phone || null }).eq("id", clientId);

  const { data: dossier, error } = await admin
    .from("dossiers")
    .insert({
      client_id: clientId,
      country_id: v.country_id,
      institution: v.institution || null,
      program: v.program || null,
      intake: v.intake || null,
      contract_signed_at: v.contract_signed_at || null,
      counselor_id: me.id,
    })
    .select("id")
    .single();
  if (error || !dossier) return { error: error?.message ?? "Création du dossier impossible" };

  // Contrat signé : la première étape est marquée terminée
  if (v.contract_signed_at) {
    const { data: first } = await admin.from("dossier_steps").select("id").eq("dossier_id", dossier.id).order("sort_order").limit(1).maybeSingle();
    if (first) await admin.from("dossier_steps").update({ status: "completed", completed_at: new Date(v.contract_signed_at).toISOString() }).eq("id", first.id);
  }
  revalidatePath("/admin/dossiers");
  redirect(`/admin/dossiers/${dossier.id}?cree=1`);
}

export async function resendInvite(clientId: string): Promise<AdminState> {
  await assertStaff();
  const admin = createAdminClient();
  const { data: p } = await admin.from("profiles").select("email, full_name, role").eq("id", clientId).single();
  if (!p?.email) return { error: "Profil introuvable" };
  try {
    await sendInvite(p.email, p.full_name ?? "", p.role);
    return { success: "Invitation renvoyée." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

// --- Dossier ------------------------------------------------------------------

export async function updateDossier(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const v = z
    .object({
      id: z.uuid(),
      institution: z.string().max(200).optional(),
      program: z.string().max(200).optional(),
      intake: z.string().max(60).optional(),
      status: z.enum(["active", "completed", "cancelled"]),
      counselor_id: z.uuid().or(z.literal("")).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!v.success) return { error: v.error.issues[0].message };
  const supabase = await createClient();
  const { error } = await supabase
    .from("dossiers")
    .update({
      institution: v.data.institution || null,
      program: v.data.program || null,
      intake: v.data.intake || null,
      status: v.data.status,
      counselor_id: v.data.counselor_id || null,
    })
    .eq("id", v.data.id);
  if (error) return { error: error.message };
  revalidatePath(`/admin/dossiers/${v.data.id}`);
  return { success: "Dossier enregistré." };
}

const STEP_WORDS: Record<StepStatus, string> = {
  pending: "à venir",
  in_progress: "en cours",
  completed: "terminée",
  failed: "non aboutie",
  skipped: "non applicable",
};

export async function setStepStatus(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const v = z
    .object({ id: z.uuid(), status: z.enum(["pending", "in_progress", "completed", "failed", "skipped"]), client_note: z.string().max(1000).optional(), notify: z.string().optional() })
    .safeParse(Object.fromEntries(form));
  if (!v.success) return { error: "Données invalides" };
  const supabase = await createClient();
  const { data: step, error } = await supabase
    .from("dossier_steps")
    .update({
      status: v.data.status,
      client_note: v.data.client_note || null,
      completed_at: ["completed", "failed"].includes(v.data.status) ? new Date().toISOString() : null,
    })
    .eq("id", v.data.id)
    .select("dossier_id, label, is_decision")
    .single();
  if (error || !step) return { error: error?.message ?? "Étape introuvable" };

  if (v.data.notify === "on") {
    const label = step.label.fr;
    const decision = step.is_decision && ["completed", "failed"].includes(v.data.status);
    await notifyClient(step.dossier_id, {
      type: "step_status",
      title: decision ? `${label} : ${v.data.status === "completed" ? "réponse positive 🎉" : "réponse reçue"}` : `Étape « ${label} » ${STEP_WORDS[v.data.status]}`,
      body: v.data.client_note || undefined,
      emailIntro: `L'étape « ${label} » de votre dossier est maintenant : ${STEP_WORDS[v.data.status]}.${v.data.client_note ? ` ${v.data.client_note}` : ""}`,
    });
  }
  revalidatePath(`/admin/dossiers/${step.dossier_id}`);
  return { success: "Étape mise à jour." };
}

export async function reviewDocument(_: AdminState, form: FormData): Promise<AdminState> {
  const me = await assertStaff();
  const v = z
    .object({ id: z.uuid(), status: z.enum(["missing", "received", "validated", "needs_correction"]), comment: z.string().max(1000).optional() })
    .safeParse(Object.fromEntries(form));
  if (!v.success) return { error: "Données invalides" };
  if (v.data.status === "needs_correction" && !v.data.comment) return { error: "Expliquez ce qui doit être corrigé." };
  const supabase = await createClient();
  const { data: doc, error } = await supabase
    .from("dossier_documents")
    .update({
      status: v.data.status as DocumentStatus,
      reviewer_comment: v.data.comment || null,
      reviewed_at: new Date().toISOString(),
      reviewed_by: me.id,
    })
    .eq("id", v.data.id)
    .select("dossier_id, label")
    .single();
  if (error || !doc) return { error: error?.message ?? "Document introuvable" };
  if (v.data.status === "validated" || v.data.status === "needs_correction") {
    await notifyClient(doc.dossier_id, {
      type: "document_review",
      title: v.data.status === "validated" ? `Document validé : ${doc.label.fr}` : `Document à corriger : ${doc.label.fr}`,
      body: v.data.comment || undefined,
      emailIntro:
        v.data.status === "validated"
          ? `Votre document « ${doc.label.fr} » a été validé.`
          : `Votre document « ${doc.label.fr} » doit être corrigé : ${v.data.comment}`,
    });
  }
  revalidatePath(`/admin/dossiers/${doc.dossier_id}`);
  return { success: "Document mis à jour." };
}

/** Ajoute une pièce attendue supplémentaire (hors liste du pays). */
export async function addDossierDocument(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const dossierId = String(form.get("dossier_id"));
  const label = String(form.get("label") ?? "").trim();
  if (label.length < 2) return { error: "Nom du document requis" };
  const supabase = await createClient();
  const { error } = await supabase.from("dossier_documents").insert({ dossier_id: dossierId, label: { fr: label }, sort_order: 999 });
  if (error) return { error: error.message };
  revalidatePath(`/admin/dossiers/${dossierId}`);
  return { success: "Pièce ajoutée." };
}

/** URL signée de courte durée : affichage dans la visionneuse, ou téléchargement si `download`. */
export async function staffDownloadUrl(kind: "document" | "agency", id: string, download = false) {
  await assertStaff();
  const supabase = await createClient();
  const row =
    kind === "agency"
      ? (await supabase.from("agency_files").select("storage_path, file_name").eq("id", id).maybeSingle()).data
      : (await supabase.from("dossier_documents").select("storage_path, file_name").eq("id", id).maybeSingle()).data;
  if (!row?.storage_path) return { error: "Fichier introuvable" };
  const { data } = await supabase.storage
    .from(kind === "agency" ? "agency-files" : "client-documents")
    .createSignedUrl(row.storage_path, 300, download ? { download: row.file_name ?? true } : undefined);
  return data ? { url: data.signedUrl } : { error: "Lien indisponible" };
}

/**
 * L'agence dépose elle-même une pièce du candidat (reçue par WhatsApp, e-mail ou en agence).
 * Remplace le fichier précédent s'il y en avait un.
 */
export async function staffUploadDocument(_: AdminState, form: FormData): Promise<AdminState> {
  const me = await assertStaff();
  const id = z.uuid().safeParse(form.get("id"));
  const status = z.enum(["received", "validated"]).safeParse(form.get("status") ?? "validated");
  const file = form.get("file");
  if (!id.success || !status.success) return { error: "Données invalides" };
  if (!(file instanceof File) || !file.size) return { error: "Choisissez un fichier" };
  if (!isAllowedMime(file.type)) return { error: "PDF, JPG ou PNG uniquement" };
  if (file.size > MAX_CLIENT_FILE) return { error: "10 Mo maximum" };

  const supabase = await createClient();
  const { data: doc } = await supabase.from("dossier_documents").select("dossier_id, storage_path").eq("id", id.data).single();
  if (!doc) return { error: "Pièce introuvable" };
  const path = `${doc.dossier_id}/${id.data}-${Date.now()}-${safeName(file.name.replace(/.[^.]+$/, ""))}.${EXT[file.type]}`;
  const { error: upErr } = await supabase.storage.from("client-documents").upload(path, file, { contentType: file.type });
  if (upErr) return { error: upErr.message };
  const { error } = await supabase
    .from("dossier_documents")
    .update({
      storage_path: path,
      file_name: file.name,
      mime_type: file.type,
      size_bytes: file.size,
      status: status.data,
      uploaded_at: new Date().toISOString(),
      reviewed_at: status.data === "validated" ? new Date().toISOString() : null,
      reviewed_by: status.data === "validated" ? me.id : null,
      reviewer_comment: null,
    })
    .eq("id", id.data);
  if (error) return { error: error.message };
  if (doc.storage_path) await supabase.storage.from("client-documents").remove([doc.storage_path]);
  revalidatePath(`/admin/dossiers/${doc.dossier_id}`);
  return { success: "Pièce déposée." };
}

const KIND_TITLES: Record<AgencyFileKind, string> = {
  contract: "Nouveau document : contrat",
  certificate: "Nouvelle attestation disponible",
  guide: "Nouveau guide disponible",
  admission_letter: "Votre lettre d'admission est disponible 🎉",
  rejection_letter: "La réponse de l'établissement est disponible",
  other: "Nouveau document disponible",
};

export async function uploadAgencyFile(_: AdminState, form: FormData): Promise<AdminState> {
  const me = await assertStaff();
  const dossierId = z.uuid().safeParse(form.get("dossier_id"));
  const kind = z.enum(["contract", "certificate", "guide", "admission_letter", "rejection_letter", "other"]).safeParse(form.get("kind"));
  const file = form.get("file");
  if (!dossierId.success || !kind.success) return { error: "Données invalides" };
  if (!(file instanceof File) || !file.size) return { error: "Choisissez un fichier" };
  if (!isAllowedMime(file.type)) return { error: "PDF, JPG ou PNG uniquement" };
  if (file.size > MAX_AGENCY_FILE) return { error: "20 Mo maximum" };
  const title = String(form.get("title") ?? "").trim() || file.name;

  const supabase = await createClient();
  const path = `${dossierId.data}/${Date.now()}-${safeName(file.name.replace(/\.[^.]+$/, ""))}.${EXT[file.type]}`;
  const { error: upErr } = await supabase.storage.from("agency-files").upload(path, file, { contentType: file.type });
  if (upErr) return { error: upErr.message };
  const { error } = await supabase.from("agency_files").insert({
    dossier_id: dossierId.data,
    kind: kind.data,
    title,
    storage_path: path,
    file_name: file.name,
    mime_type: file.type,
    size_bytes: file.size,
    uploaded_by: me.id,
  });
  if (error) return { error: error.message };
  if (form.get("notify") === "on") {
    await notifyClient(dossierId.data, {
      type: "new_file",
      title: KIND_TITLES[kind.data],
      body: title,
      emailIntro: `Un nouveau document « ${title} » a été déposé dans votre espace. Connectez-vous pour le télécharger.`,
    });
  }
  revalidatePath(`/admin/dossiers/${dossierId.data}`);
  return { success: "Fichier déposé." };
}

export async function deleteAgencyFile(id: string) {
  await assertStaff();
  const supabase = await createClient();
  const { data } = await supabase.from("agency_files").delete().eq("id", id).select("storage_path, dossier_id").single();
  if (data) {
    await supabase.storage.from("agency-files").remove([data.storage_path]);
    revalidatePath(`/admin/dossiers/${data.dossier_id}`);
  }
}

export async function addInternalNote(_: AdminState, form: FormData): Promise<AdminState> {
  const me = await assertStaff();
  const dossierId = String(form.get("dossier_id"));
  const body = String(form.get("body") ?? "").trim();
  if (!body) return { error: "Note vide" };
  const supabase = await createClient();
  const { error } = await supabase.from("internal_notes").insert({ dossier_id: dossierId, author_id: me.id, body });
  if (error) return { error: error.message };
  revalidatePath(`/admin/dossiers/${dossierId}`);
  return { success: "Note ajoutée." };
}

export async function sendStaffMessage(dossierId: string, body: string) {
  const me = await assertStaff();
  const text = body.trim();
  if (!text) return { error: "Message vide" };
  const supabase = await createClient();
  const { error } = await supabase.from("messages").insert({ dossier_id: dossierId, sender_id: me.id, body: text });
  if (error) return { error: error.message };
  await notifyClient(dossierId, {
    type: "message",
    title: "Nouveau message de votre conseiller",
    body: text.slice(0, 140),
    emailIntro: `Vous avez reçu un nouveau message de votre conseiller AFRIGATE TRAVEL : « ${text.slice(0, 300)} »`,
  });
  revalidatePath(`/admin/dossiers/${dossierId}`);
  return { ok: true };
}

/**
 * Suppression définitive (RGPD) : fichiers, dossier et — s'il n'a plus d'autre dossier —
 * compte du candidat. Réservé au super-admin.
 */
export async function deleteDossierPermanently(dossierId: string): Promise<AdminState> {
  const me = await assertStaff();
  if (me.role !== "super_admin") return { error: "Réservé au super-admin" };
  const admin = createAdminClient();
  const { data: d } = await admin.from("dossiers").select("client_id").eq("id", dossierId).single();
  if (!d) return { error: "Dossier introuvable" };
  for (const bucket of ["client-documents", "agency-files"]) {
    const { data: files } = await admin.storage.from(bucket).list(dossierId, { limit: 1000 });
    if (files?.length) await admin.storage.from(bucket).remove(files.map((f) => `${dossierId}/${f.name}`));
  }
  await admin.from("dossiers").delete().eq("id", dossierId);
  const { count } = await admin.from("dossiers").select("id", { count: "exact", head: true }).eq("client_id", d.client_id);
  if (!count) await admin.auth.admin.deleteUser(d.client_id);
  revalidatePath("/admin/dossiers");
  redirect("/admin/dossiers");
}

// --- Équipe -----------------------------------------------------------------------

export async function inviteStaff(_: AdminState, form: FormData): Promise<AdminState> {
  const me = await assertStaff();
  if (me.role !== "super_admin") return { error: "Réservé au super-admin" };
  const v = z
    .object({ full_name: z.string().trim().min(2), email: z.email(), role: z.enum(["super_admin", "counselor"]) })
    .safeParse(Object.fromEntries(form));
  if (!v.success) return { error: "Nom, e-mail et rôle requis" };
  const admin = createAdminClient();
  const { data: existing } = await admin.from("profiles").select("id").eq("email", v.data.email).maybeSingle();
  try {
    const id = existing?.id ?? (await sendInvite(v.data.email, v.data.full_name, v.data.role));
    await admin.from("profiles").update({ role: v.data.role, full_name: v.data.full_name }).eq("id", id);
    if (existing) await sendInvite(v.data.email, v.data.full_name, v.data.role);
  } catch (e) {
    return { error: (e as Error).message };
  }
  revalidatePath("/admin/equipe");
  return { success: "Invitation envoyée." };
}

export async function setStaffRole(userId: string, role: AppRole): Promise<AdminState> {
  const me = await assertStaff();
  if (me.role !== "super_admin") return { error: "Réservé au super-admin" };
  if (userId === me.id) return { error: "Vous ne pouvez pas modifier votre propre rôle." };
  const admin = createAdminClient();
  await admin.from("profiles").update({ role }).eq("id", userId);
  revalidatePath("/admin/equipe");
  return { success: "Rôle mis à jour." };
}
