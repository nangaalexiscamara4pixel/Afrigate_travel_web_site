import type { Metadata } from "next";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ActionButton, ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { deleteStat, moveSimple, saveStat } from "@/app/actions/admin-content";
import type { SiteStat } from "@/types/database";

export const metadata: Metadata = { title: "Chiffres clés" };

function StatForm({ s }: { s?: SiteStat }) {
  return (
    <ActionForm action={saveStat} className="grid gap-3">
      {s && <input type="hidden" name="id" value={s.id} />}
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr_1fr_.6fr_.6fr]">
        <label className="grid gap-1 text-sm">Clé<Input name="key" defaultValue={s?.key} placeholder="candidats" required /></label>
        <label className="grid gap-1 text-sm">Libellé<Input name="label" defaultValue={s?.label.fr} required /></label>
        <label className="grid gap-1 text-sm">Valeur<Input name="value" type="number" min={0} defaultValue={s?.value ?? 0} required /></label>
        <label className="grid gap-1 text-sm">Avant<Input name="prefix" defaultValue={s?.prefix} maxLength={5} /></label>
        <label className="grid gap-1 text-sm">Après<Input name="suffix" defaultValue={s?.suffix} maxLength={5} placeholder="+ ou %" /></label>
      </div>
      <div className="flex items-center gap-4">
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_visible" defaultChecked={s?.is_visible ?? true} className="size-4 accent-[var(--brand-orange)]" /> Affiché
        </label>
        <SubmitButton size="sm">Enregistrer</SubmitButton>
      </div>
    </ActionForm>
  );
}

export default async function StatsAdmin() {
  const supabase = await createClient();
  const { data: items } = await supabase.from("site_stats").select("*").order("sort_order");
  return (
    <>
      <PageHeader title="Chiffres clés" description="Compteurs animés de l'accueil (ex. candidats accompagnés, taux de réussite)." />
      <div className="grid gap-3">
        {items?.map((s, i) => (
          <Panel key={s.id}>
            <div className="mb-3 flex items-center gap-2">
              <span className="flex-1 font-display text-2xl font-semibold text-highlight">{s.prefix}{s.value}{s.suffix}</span>
              <ActionButton size="icon" variant="ghost" aria-label="Monter" disabled={i === 0} run={moveSimple.bind(null, "site_stats", s.id, -1)}><ArrowUp /></ActionButton>
              <ActionButton size="icon" variant="ghost" aria-label="Descendre" disabled={i === items.length - 1} run={moveSimple.bind(null, "site_stats", s.id, 1)}><ArrowDown /></ActionButton>
              <ActionButton size="icon" variant="ghost" className="text-destructive" aria-label="Supprimer" confirmText="Supprimer ce chiffre ?" run={deleteStat.bind(null, s.id)}><Trash2 /></ActionButton>
            </div>
            <StatForm s={s} />
          </Panel>
        ))}
      </div>
      <Panel title="Ajouter un chiffre" className="mt-6"><StatForm /></Panel>
    </>
  );
}
