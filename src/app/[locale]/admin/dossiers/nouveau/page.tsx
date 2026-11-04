import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/form-controls";
import { createClientDossier } from "@/app/actions/admin-dossiers";

export const metadata: Metadata = { title: "Nouveau candidat" };

export default async function NewDossier() {
  const supabase = await createClient();
  const { data: countries } = await supabase.from("countries").select("id, name").order("sort_order");
  return (
    <>
      <PageHeader
        title="Nouveau candidat sous contrat"
        description="Le candidat reçoit un e-mail d'invitation pour choisir son mot de passe. Les étapes de suivi et documents du pays sont ajoutés automatiquement."
      />
      <Panel>
        <ActionForm action={createClientDossier} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1 text-sm">Nom complet *<Input name="full_name" required /></label>
            <label className="grid gap-1 text-sm">E-mail *<Input name="email" type="email" required /></label>
            <label className="grid gap-1 text-sm">Téléphone / WhatsApp<Input name="phone" placeholder="+224…" /></label>
            <label className="grid gap-1 text-sm">
              Pays de destination *
              <Select name="country_id" required defaultValue="">
                <option value="" disabled>Choisir…</option>
                {countries?.map((c) => <option key={c.id} value={c.id}>{c.name.fr}</option>)}
              </Select>
            </label>
            <label className="grid gap-1 text-sm">Établissement<Input name="institution" /></label>
            <label className="grid gap-1 text-sm">Formation<Input name="program" /></label>
            <label className="grid gap-1 text-sm">Rentrée visée<Input name="intake" placeholder="ex. Septembre 2027" /></label>
            <label className="grid gap-1 text-sm">Date de signature du contrat<Input name="contract_signed_at" type="date" /></label>
          </div>
          <SubmitButton className="justify-self-start">Créer le compte et envoyer l&apos;invitation</SubmitButton>
        </ActionForm>
      </Panel>
    </>
  );
}
