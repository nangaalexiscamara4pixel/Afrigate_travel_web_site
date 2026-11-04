"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { EXT, MAX_CLIENT_FILE, isAllowedMime, safeName } from "@/lib/files";
import { adminEmail, sendEmail } from "@/lib/email/send";
import { esc, layout, paragraphs } from "@/lib/email/templates";
import { siteConfig } from "@/config/site";

async function me() {
  const p = await getCurrentProfile();
  if (!p || p.role !== "client") throw new Error("Accès réservé aux candidats");
  return p;
}

/**
 * Étape 1 du dépôt : URL d'envoi signée vers le bucket privé.
 * La RLS garantit que le document appartient bien au dossier du candidat.
 */
export async function createDocumentUpload(input: { documentId: string; fileName: string; mime: string; size: number }) {
  await me();
  const v = z.object({ documentId: z.uuid(), fileName: z.string().min(1).max(200), mime: z.string(), size: z.number().int().positive() }).parse(input);
  if (!isAllowedMime(v.mime)) return { error: "Format non accepté : PDF, JPG ou PNG uniquement." };
  if (v.size > MAX_CLIENT_FILE) return { error: "Fichier trop lourd (10 Mo maximum)." };

  const supabase = await createClient();
  const { data: doc } = await supabase.from("dossier_documents").select("id, dossier_id, status").eq("id", v.documentId).maybeSingle();
  if (!doc) return { error: "Document introuvable." };
  if (!["missing", "needs_correction"].includes(doc.status)) return { error: "Ce document a déjà été reçu." };

  const path = `${doc.dossier_id}/${doc.id}-${Date.now()}-${safeName(v.fileName.replace(/\.[^.]+$/, ""))}.${EXT[v.mime]}`;
  const { data, error } = await supabase.storage.from("client-documents").createSignedUploadUrl(path);
  if (error || !data) return { error: "Impossible de préparer l'envoi : " + (error?.message ?? "") };
  return { path, token: data.token };
}

/** Étape 2 : le fichier est envoyé, on met à jour la pièce (statut « reçu ») et on prévient l'agence. */
export async function confirmDocumentUpload(input: { documentId: string; path: string; fileName: string; mime: string; size: number }) {
  const profile = await me();
  const v = z.object({ documentId: z.uuid(), path: z.string(), fileName: z.string().max(200), mime: z.string(), size: z.number().int() }).parse(input);
  if (!isAllowedMime(v.mime) || v.size > MAX_CLIENT_FILE) return { error: "Fichier refusé." };

  const supabase = await createClient();
  const { data: doc } = await supabase
    .from("dossier_documents")
    .update({ status: "received", storage_path: v.path, file_name: v.fileName, mime_type: v.mime, size_bytes: v.size })
    .eq("id", v.documentId)
    .select("label, dossier_id")
    .maybeSingle();
  if (!doc || !v.path.startsWith(doc.dossier_id + "/")) return { error: "Mise à jour impossible." };

  const to = adminEmail();
  if (to)
    await sendEmail({
      to,
      subject: `Nouveau document reçu — ${profile.full_name}`,
      html: layout({
        title: "Un candidat a déposé un document",
        body: `<p style="margin:0">${esc(profile.full_name)} a déposé : <strong>${esc(doc.label.fr)}</strong>.</p>`,
        cta: { label: "Vérifier le document", url: `${siteConfig.url}/admin/dossiers/${doc.dossier_id}` },
      }),
    });
  revalidatePath("/espace-client");
  return { ok: true };
}

/** URL de téléchargement temporaire (60 s) d'un fichier du candidat ou de l'agence. */
export async function getDownloadUrl(kind: "document" | "agency", id: string) {
  await me();
  const supabase = await createClient();
  const row =
    kind === "agency"
      ? (await supabase.from("agency_files").select("storage_path").eq("id", id).maybeSingle()).data
      : (await supabase.from("dossier_documents").select("storage_path").eq("id", id).maybeSingle()).data;
  if (!row?.storage_path) return { error: "Fichier introuvable." };
  const bucket = kind === "agency" ? "agency-files" : "client-documents";
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(row.storage_path, 60, { download: true });
  if (error || !data) return { error: "Lien indisponible." };
  return { url: data.signedUrl };
}

export async function sendClientMessage(dossierId: string, body: string) {
  const profile = await me();
  const text = body.trim();
  if (!text || text.length > 5000) return { error: "Message vide ou trop long." };
  const supabase = await createClient();
  const { error } = await supabase.from("messages").insert({ dossier_id: dossierId, sender_id: profile.id, body: text });
  if (error) return { error: "Envoi impossible." };
  const to = adminEmail();
  if (to)
    await sendEmail({
      to,
      subject: `Nouveau message de ${profile.full_name}`,
      html: layout({
        title: `Message de ${profile.full_name}`,
        body: paragraphs(text),
        cta: { label: "Répondre", url: `${siteConfig.url}/admin/dossiers/${dossierId}#messages` },
      }),
    });
  revalidatePath("/espace-client");
  return { ok: true };
}

export async function markNotificationsRead() {
  const profile = await me();
  const supabase = await createClient();
  await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", profile.id).is("read_at", null);
  await supabase
    .from("messages")
    .update({ read_at: new Date().toISOString() })
    .neq("sender_id", profile.id)
    .is("read_at", null);
  revalidatePath("/espace-client");
}

/** Demande de suppression des données (RGPD) : l'agence est prévenue et traite la demande. */
export async function requestDataDeletion() {
  const profile = await me();
  const supabase = await createClient();
  const { data: dossiers } = await supabase.from("dossiers").select("id").eq("client_id", profile.id);
  const admin = createAdminClient();
  for (const d of dossiers ?? []) {
    await admin.from("internal_notes").insert({ dossier_id: d.id, body: `Demande de suppression des données (RGPD) envoyée par le candidat le ${new Date().toLocaleString("fr-FR")}.` });
  }
  const to = adminEmail();
  if (to)
    await sendEmail({
      to,
      subject: `Demande de suppression des données — ${profile.full_name}`,
      html: layout({
        title: "Demande RGPD de suppression des données",
        body: `<p style="margin:0">${esc(profile.full_name)} (${esc(profile.email)}) demande la suppression de ses données personnelles. Traitez la demande depuis la fiche du dossier (« Supprimer définitivement »).</p>`,
        cta: { label: "Ouvrir les dossiers", url: `${siteConfig.url}/admin/dossiers` },
      }),
    });
  return { ok: true };
}
