import type { Metadata } from "next";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ActionButton, ActionForm } from "@/components/admin/action-form";
import { RichText } from "@/components/admin/rich-text";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { deleteFaq, moveSimple, saveFaq } from "@/app/actions/admin-content";
import type { Faq } from "@/types/database";

export const metadata: Metadata = { title: "FAQ générale" };

function FaqForm({ f }: { f?: Faq }) {
  return (
    <ActionForm action={saveFaq} className="grid gap-3">
      {f && <input type="hidden" name="id" value={f.id} />}
      <label className="grid gap-1 text-sm">Question<Input name="question" defaultValue={f?.question.fr} required /></label>
      <div className="grid gap-1 text-sm">Réponse<RichText name="answer" defaultValue={f?.answer.fr} label="Réponse" /></div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_published" defaultChecked={f?.is_published ?? true} className="size-4 accent-[var(--brand-orange)]" /> Publiée
      </label>
      <SubmitButton size="sm" className="justify-self-start">Enregistrer</SubmitButton>
    </ActionForm>
  );
}

export default async function FaqAdmin() {
  const supabase = await createClient();
  const { data: items } = await supabase.from("faqs").select("*").order("sort_order");
  return (
    <>
      <PageHeader title="FAQ générale" description="Questions affichées sur l'accueil. Les FAQ propres à chaque pays se gèrent dans « Pays & contenus »." />
      <div className="grid gap-3">
        {items?.map((f, i) => (
          <details key={f.id} className="rounded-2xl border bg-card p-4 shadow-soft">
            <summary className="flex cursor-pointer items-center gap-2">
              <span className="flex-1 truncate font-medium">{f.question.fr}</span>
              {!f.is_published && <Badge variant="outline">Masquée</Badge>}
              <ActionButton size="icon" variant="ghost" aria-label="Monter" disabled={i === 0} run={moveSimple.bind(null, "faqs", f.id, -1)}><ArrowUp /></ActionButton>
              <ActionButton size="icon" variant="ghost" aria-label="Descendre" disabled={i === items.length - 1} run={moveSimple.bind(null, "faqs", f.id, 1)}><ArrowDown /></ActionButton>
              <ActionButton size="icon" variant="ghost" className="text-destructive" aria-label="Supprimer" confirmText="Supprimer cette question ?" run={deleteFaq.bind(null, f.id)}><Trash2 /></ActionButton>
            </summary>
            <div className="mt-4"><FaqForm f={f} /></div>
          </details>
        ))}
      </div>
      <Panel title="Ajouter une question" className="mt-6"><FaqForm /></Panel>
    </>
  );
}
