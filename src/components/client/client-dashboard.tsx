import { Building2, CalendarRange, GraduationCap, PartyPopper } from "lucide-react";
import type { createClient } from "@/lib/supabase/server";
import { Flag } from "@/components/flag";
import { Panel } from "@/components/admin/ui";
import { DossierTimeline, ProgressBar } from "@/components/client/dossier-timeline";
import { AgencyFilesPanel, DocumentsPanel } from "@/components/client/documents-panel";
import { MessagesPanel } from "@/components/client/messages-panel";
import { DeleteDataButton } from "@/components/client/delete-data";
import { sendClientMessage } from "@/app/actions/client";
import { dossierProgress } from "@/lib/dossier";
import type { Dossier } from "@/types/database";

/**
 * Tableau de bord du candidat. Utilisé par l'espace client et par l'aperçu de l'admin
 * (`preview` : lecture seule, aucun dépôt, téléchargement, message ni demande RGPD).
 */
export async function ClientDashboard({
  supabase,
  dossier,
  dossiers,
  client,
  preview = false,
}: {
  supabase: Awaited<ReturnType<typeof createClient>>;
  dossier: Dossier;
  dossiers: Dossier[];
  client: { id: string; fullName: string | null };
  preview?: boolean;
}) {
  const [{ data: country }, { data: steps }, { data: documents }, { data: files }, { data: messages }] = await Promise.all([
    supabase.from("countries").select("name, iso_code").eq("id", dossier.country_id).single(),
    supabase.from("dossier_steps").select("*").eq("dossier_id", dossier.id).order("sort_order"),
    supabase.from("dossier_documents").select("*").eq("dossier_id", dossier.id).order("sort_order"),
    supabase.from("agency_files").select("*").eq("dossier_id", dossier.id).order("created_at", { ascending: false }),
    supabase.from("messages").select("*").eq("dossier_id", dossier.id).order("created_at"),
  ]);
  const senderIds = [...new Set((messages ?? []).map((m) => m.sender_id))];
  const { data: senders } = senderIds.length ? await supabase.from("profiles").select("id, full_name").in("id", senderIds) : { data: [] };
  const names = Object.fromEntries((senders ?? []).map((s) => [s.id, s.id === client.id ? "Vous" : `${s.full_name ?? "Conseiller"} · AFRIGATE`]));
  const progress = dossierProgress(steps ?? []);
  const letters = (files ?? []).filter((f) => f.kind === "admission_letter" || f.kind === "rejection_letter");

  return (
    <div className="grid gap-6">
      <section className="bg-gradient-night dark relative overflow-hidden rounded-3xl p-6 text-foreground sm:p-8">
        <div aria-hidden className="absolute -top-20 -right-20 size-72 rounded-full bg-orange/25 blur-3xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Bonjour {client.fullName?.split(" ")[0]} 👋</p>
            <h1 className="mt-1 flex items-center gap-3 text-3xl font-semibold sm:text-4xl">
              {country && <Flag iso={country.iso_code} className="h-7 w-10.5 rounded-md" />}
              Mon projet : {country?.name.fr}
            </h1>
            <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              {dossier.institution && <li className="flex items-center gap-2"><Building2 className="size-4" /> {dossier.institution}</li>}
              {dossier.program && <li className="flex items-center gap-2"><GraduationCap className="size-4" /> {dossier.program}</li>}
              {dossier.intake && <li className="flex items-center gap-2"><CalendarRange className="size-4" /> Rentrée : {dossier.intake}</li>}
            </ul>
          </div>
          {!preview && dossiers.length > 1 && (
            <form className="text-sm">
              <select name="dossier" defaultValue={dossier.id} className="rounded-full border bg-transparent px-3 py-2">
                {dossiers.map((d) => <option key={d.id} value={d.id}>{d.program ?? d.institution ?? "Dossier"}</option>)}
              </select>
              <button className="ml-2 underline">Afficher</button>
            </form>
          )}
        </div>
        <div className="relative mt-6 max-w-xl">
          <ProgressBar value={progress} />
        </div>
      </section>

      {letters.length > 0 && (
        <Panel title="📩 Réponse de l'établissement" className="border-orange/40">
          <p className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
            <PartyPopper className="size-4 text-highlight" /> Une lettre a été déposée sur votre espace.
          </p>
          <AgencyFilesPanel files={letters} readOnly={preview} />
        </Panel>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Panel title="Suivi de mon dossier">
          <DossierTimeline steps={steps ?? []} />
        </Panel>
        <div className="grid content-start gap-6">
          <Panel title="Mes documents">
            <DocumentsPanel documents={documents ?? []} readOnly={preview} />
          </Panel>
          <Panel title="Documents de l'agence">
            <AgencyFilesPanel files={files ?? []} readOnly={preview} />
          </Panel>
        </div>
      </div>

      <Panel title="Messagerie avec l'agence">
        <div id="messages">
          <MessagesPanel
            messages={messages ?? []}
            meId={client.id}
            names={names}
            send={sendClientMessage.bind(null, dossier.id)}
            readOnly={preview}
          />
        </div>
      </Panel>

      <Panel title="Mes données personnelles">
        <p className="mb-3 text-sm text-muted-foreground">
          Conformément au RGPD, vous pouvez demander la suppression de vos données. L&apos;agence traitera votre demande et vous
          confirmera la suppression.
        </p>
        {!preview && <DeleteDataButton />}
      </Panel>
    </div>
  );
}
