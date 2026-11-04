import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye, Mail, Phone, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { DOCUMENT_STATUS, PageHeader, Panel, STEP_STATUS, StatusBadge, formatDateTime } from "@/components/admin/ui";
import { ActionButton, ActionForm } from "@/components/admin/action-form";
import { FileViewer } from "@/components/admin/dossier-widgets";
import { MessagesPanel } from "@/components/client/messages-panel";
import { ProgressBar } from "@/components/client/dossier-timeline";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Alert, Select, Textarea } from "@/components/ui/form-controls";
import { Flag } from "@/components/flag";
import { dossierProgress } from "@/lib/dossier";
import { formatSize } from "@/lib/files";
import {
  addDossierDocument,
  addInternalNote,
  deleteAgencyFile,
  deleteDossierPermanently,
  resendInvite,
  reviewDocument,
  staffUploadDocument,
  sendStaffMessage,
  setStepStatus,
  updateDossier,
  uploadAgencyFile,
} from "@/app/actions/admin-dossiers";

export const metadata: Metadata = { title: "Dossier" };

const FILE_KINDS = [
  ["admission_letter", "Lettre d'admission"],
  ["rejection_letter", "Lettre de rejet / réponse"],
  ["contract", "Contrat"],
  ["certificate", "Attestation"],
  ["guide", "Guide"],
  ["other", "Autre"],
] as const;

export default async function DossierAdmin({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { id } = await params;
  const { cree } = await searchParams;
  const supabase = await createClient();
  const me = await getCurrentProfile();
  const { data: d } = await supabase.from("dossiers").select("*").eq("id", id).maybeSingle();
  if (!d) notFound();

  const [{ data: client }, { data: country }, { data: steps }, { data: docs }, { data: files }, { data: notes }, { data: messages }, { data: staff }] =
    await Promise.all([
      supabase.from("profiles").select("*").eq("id", d.client_id).single(),
      supabase.from("countries").select("name, iso_code").eq("id", d.country_id).single(),
      supabase.from("dossier_steps").select("*").eq("dossier_id", id).order("sort_order"),
      supabase.from("dossier_documents").select("*").eq("dossier_id", id).order("sort_order"),
      supabase.from("agency_files").select("*").eq("dossier_id", id).order("created_at", { ascending: false }),
      supabase.from("internal_notes").select("*").eq("dossier_id", id).order("created_at", { ascending: false }),
      supabase.from("messages").select("*").eq("dossier_id", id).order("created_at"),
      supabase.from("profiles").select("id, full_name, role").in("role", ["super_admin", "counselor"]),
    ]);
  const names: Record<string, string> = Object.fromEntries((staff ?? []).map((s) => [s.id, `${s.full_name ?? "Équipe"} · AFRIGATE`]));
  if (client) names[client.id] = client.full_name ?? "Candidat";

  return (
    <>
      <Link href="/admin/dossiers" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Tous les dossiers
      </Link>
      {cree && <Alert variant="success" className="mb-4">Compte créé : l&apos;invitation a été envoyée au candidat.</Alert>}
      <PageHeader
        title={client?.full_name ?? "Candidat"}
        description={`Dossier ${country?.name.fr ?? ""} · créé le ${formatDateTime(d.created_at)}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href={`/admin/dossiers/${id}/apercu`}>
                <Eye /> Voir comme le candidat
              </Link>
            </Button>
            {country && <Flag iso={country.iso_code} className="h-8 w-12 self-center rounded-md" />}
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="grid content-start gap-5">
          <Panel title="Étapes du dossier">
            <div className="mb-5"><ProgressBar value={dossierProgress(steps ?? [])} /></div>
            <ol className="grid gap-2">
              {steps?.map((s) => (
                <li key={s.id} className="rounded-xl border p-3">
                  <ActionForm action={setStepStatus} className="grid gap-2">
                    <input type="hidden" name="id" value={s.id} />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="min-w-0 flex-1 font-medium">
                        {s.label.fr} {s.is_decision && <span className="text-xs text-muted-foreground">(décision)</span>}
                      </span>
                      <StatusBadge map={STEP_STATUS} value={s.status} />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Select name="status" defaultValue={s.status} className="h-9 w-48 text-sm" aria-label="Statut">
                        {Object.entries(STEP_STATUS).map(([k, v]) => (
                          <option key={k} value={k}>
                            {s.is_decision && k === "completed" ? "Obtenu(e)" : s.is_decision && k === "failed" ? "Refusé(e)" : v.label}
                          </option>
                        ))}
                      </Select>
                      <Input name="client_note" defaultValue={s.client_note ?? ""} placeholder="Message visible par le candidat (facultatif)" className="h-9 min-w-48 flex-1" />
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <input type="checkbox" name="notify" defaultChecked className="accent-[var(--brand-orange)]" /> Prévenir le candidat (e-mail + notification)
                      </label>
                      <SubmitButton size="sm" variant="secondary" className="ml-auto">Mettre à jour</SubmitButton>
                    </div>
                  </ActionForm>
                </li>
              ))}
            </ol>
          </Panel>

          <Panel title="Documents du candidat">
            <ul className="grid gap-2">
              {docs?.map((doc) => (
                <li key={doc.id} className="rounded-xl border p-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="min-w-0 flex-1 font-medium">{doc.label.fr}</span>
                    <StatusBadge map={DOCUMENT_STATUS} value={doc.status} />
                  </div>
                  {doc.storage_path && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <span className="min-w-0 flex-1 truncate">
                        {doc.file_name} {doc.size_bytes ? `· ${formatSize(doc.size_bytes)}` : ""}
                        {doc.uploaded_at && ` · déposé le ${formatDateTime(doc.uploaded_at)}`}
                      </span>
                      <FileViewer kind="document" id={doc.id} fileName={doc.file_name ?? "document"} mime={doc.mime_type} />
                    </div>
                  )}
                  <details className="mt-2 text-sm">
                    <summary className="cursor-pointer text-xs font-medium text-highlight">
                      {doc.storage_path ? "Remplacer le fichier" : "Déposer la pièce pour le candidat"}
                    </summary>
                    <ActionForm action={staffUploadDocument} className="mt-2 flex flex-wrap items-center gap-2 rounded-xl bg-muted/50 p-3">
                      <input type="hidden" name="id" value={doc.id} />
                      <Input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" required className="h-auto min-w-56 flex-1 py-1.5" />
                      <Select name="status" defaultValue="validated" className="h-9 w-40 text-sm" aria-label="Statut après dépôt">
                        <option value="validated">Validé</option>
                        <option value="received">Reçu (à vérifier)</option>
                      </Select>
                      <SubmitButton size="sm">Déposer</SubmitButton>
                      <p className="w-full text-xs text-muted-foreground">PDF, JPG ou PNG, 10 Mo maximum.</p>
                    </ActionForm>
                  </details>
                  {doc.storage_path && (
                    <ActionForm action={reviewDocument} className="mt-2 flex flex-wrap gap-2">
                      <input type="hidden" name="id" value={doc.id} />
                      <Select name="status" defaultValue={doc.status === "received" ? "validated" : doc.status} className="h-9 w-40 text-sm" aria-label="Décision">
                        <option value="validated">Valider</option>
                        <option value="needs_correction">À corriger</option>
                        <option value="received">Reçu (à vérifier)</option>
                        <option value="missing">Manquant</option>
                      </Select>
                      <Input name="comment" defaultValue={doc.reviewer_comment ?? ""} placeholder="Commentaire (obligatoire si « à corriger »)" className="h-9 min-w-48 flex-1" />
                      <SubmitButton size="sm" variant="secondary">OK</SubmitButton>
                    </ActionForm>
                  )}
                </li>
              ))}
            </ul>
            <ActionForm action={addDossierDocument} className="mt-4 flex gap-2">
              <input type="hidden" name="dossier_id" value={id} />
              <Input name="label" placeholder="Ajouter une pièce demandée…" className="h-9" />
              <SubmitButton size="sm" variant="outline">Ajouter</SubmitButton>
            </ActionForm>
          </Panel>

          <Panel title="Fichiers déposés pour le candidat">
            <ul className="mb-4 grid gap-2">
              {files?.map((f) => (
                <li key={f.id} className="flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm">
                  <span className="min-w-0 flex-1">
                    <span className="font-medium">{f.title}</span>
                    <span className="block text-xs text-muted-foreground">
                      {FILE_KINDS.find(([k]) => k === f.kind)?.[1]} · {formatDateTime(f.created_at)}
                    </span>
                  </span>
                  <FileViewer kind="agency" id={f.id} fileName={f.file_name} mime={f.mime_type} />
                  <ActionButton size="icon" variant="ghost" aria-label="Supprimer" confirmText="Supprimer ce fichier ?" run={deleteAgencyFile.bind(null, f.id)}>
                    <Trash2 />
                  </ActionButton>
                </li>
              ))}
              {!files?.length && <li className="text-sm text-muted-foreground">Aucun fichier.</li>}
            </ul>
            <ActionForm action={uploadAgencyFile} className="grid gap-2 rounded-xl bg-muted/50 p-3">
              <input type="hidden" name="dossier_id" value={id} />
              <div className="grid gap-2 sm:grid-cols-2">
                <Select name="kind" defaultValue="admission_letter" aria-label="Type">
                  {FILE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </Select>
                <Input name="title" placeholder="Titre affiché (facultatif)" />
              </div>
              <Input name="file" type="file" accept=".pdf,.jpg,.jpeg,.png" required className="py-2" />
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" name="notify" defaultChecked className="accent-[var(--brand-orange)]" /> Prévenir le candidat (e-mail + notification)
              </label>
              <SubmitButton size="sm" className="justify-self-start">Déposer</SubmitButton>
            </ActionForm>
          </Panel>

          <Panel title="Messagerie">
            <div id="messages">
              <MessagesPanel messages={messages ?? []} meId={me!.id} names={names} send={sendStaffMessage.bind(null, id)} />
            </div>
          </Panel>
        </div>

        <div className="grid content-start gap-5">
          <Panel title="Candidat">
            <div className="grid gap-2 text-sm">
              <a href={`mailto:${client?.email}`} className="flex items-center gap-2 hover:text-highlight"><Mail className="size-4" /> {client?.email}</a>
              {client?.phone && <a href={`tel:${client.phone}`} className="flex items-center gap-2 hover:text-highlight"><Phone className="size-4" /> {client.phone}</a>}
              <ActionButton size="sm" variant="outline" className="mt-2 justify-self-start" run={resendInvite.bind(null, d.client_id)}>
                Renvoyer l&apos;invitation
              </ActionButton>
            </div>
          </Panel>

          <Panel title="Informations du dossier">
            <ActionForm action={updateDossier} className="grid gap-3 text-sm">
              <input type="hidden" name="id" value={id} />
              <label className="grid gap-1">Établissement<Input name="institution" defaultValue={d.institution ?? ""} /></label>
              <label className="grid gap-1">Formation<Input name="program" defaultValue={d.program ?? ""} /></label>
              <label className="grid gap-1">Rentrée<Input name="intake" defaultValue={d.intake ?? ""} /></label>
              <label className="grid gap-1">
                Statut
                <Select name="status" defaultValue={d.status}>
                  <option value="active">En cours</option>
                  <option value="completed">Terminé</option>
                  <option value="cancelled">Annulé</option>
                </Select>
              </label>
              <label className="grid gap-1">
                Conseiller·ère
                <Select name="counselor_id" defaultValue={d.counselor_id ?? ""}>
                  <option value="">—</option>
                  {staff?.map((s) => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </Select>
              </label>
              <SubmitButton size="sm" variant="secondary" className="justify-self-start">Enregistrer</SubmitButton>
            </ActionForm>
          </Panel>

          <Panel title="Notes internes">
            <p className="mb-3 text-xs text-muted-foreground">Jamais visibles par le candidat.</p>
            <ActionForm action={addInternalNote} className="mb-4 grid gap-2">
              <input type="hidden" name="dossier_id" value={id} />
              <Textarea name="body" rows={3} className="min-h-0" placeholder="Ajouter une note…" />
              <SubmitButton size="sm" variant="outline" className="justify-self-start">Ajouter</SubmitButton>
            </ActionForm>
            <ul className="grid gap-2">
              {notes?.map((n) => (
                <li key={n.id} className="rounded-xl bg-muted p-3 text-sm">
                  <p className="whitespace-pre-wrap">{n.body}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {(n.author_id && names[n.author_id]) || "Système"} · {formatDateTime(n.created_at)}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>

          {me?.role === "super_admin" && (
            <Panel title="Zone sensible" className="border-destructive/30">
              <p className="mb-3 text-sm text-muted-foreground">
                Suppression définitive (RGPD) : dossier, fichiers et — s&apos;il n&apos;a pas d&apos;autre dossier — compte du candidat.
              </p>
              <ActionButton
                variant="destructive"
                size="sm"
                confirmText="Supprimer DÉFINITIVEMENT ce dossier, ses fichiers et le compte du candidat ? Cette action est irréversible."
                run={deleteDossierPermanently.bind(null, id)}
              >
                <Trash2 /> Supprimer définitivement
              </ActionButton>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
