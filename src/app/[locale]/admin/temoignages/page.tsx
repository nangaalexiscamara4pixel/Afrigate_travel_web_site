import type { Metadata } from "next";
import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ActionButton, ActionForm } from "@/components/admin/action-form";
import { ImageField } from "@/components/admin/image-field";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Select, Textarea } from "@/components/ui/form-controls";
import { Badge } from "@/components/ui/badge";
import { deleteTestimonial, moveSimple, saveTestimonial } from "@/app/actions/admin-content";
import type { Testimonial } from "@/types/database";

export const metadata: Metadata = { title: "Témoignages" };

function TestimonialForm({ t, countries }: { t?: Testimonial; countries: { id: string; name: { fr: string } }[] }) {
  return (
    <ActionForm action={saveTestimonial} className="grid gap-3">
      {t && <input type="hidden" name="id" value={t.id} />}
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="grid gap-1 text-sm">Nom affiché<Input name="author_name" defaultValue={t?.author_name} required /></label>
        <label className="grid gap-1 text-sm">Précision<Input name="author_detail" defaultValue={t?.author_detail.fr} placeholder="ex. Master à Lyon" /></label>
        <label className="grid gap-1 text-sm">
          Pays
          <Select name="country_id" defaultValue={t?.country_id ?? ""}>
            <option value="">—</option>
            {countries.map((c) => <option key={c.id} value={c.id}>{c.name.fr}</option>)}
          </Select>
        </label>
      </div>
      <label className="grid gap-1 text-sm">Témoignage<Textarea name="quote" rows={3} defaultValue={t?.quote.fr} required /></label>
      <ImageField name="photo_url" label="Photo (facultatif, avec l'accord de la personne)" folder="temoignages" defaultValue={t?.photo_url} />
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="is_published" defaultChecked={t?.is_published ?? true} className="size-4 accent-[var(--brand-orange)]" /> Publié
      </label>
      <SubmitButton size="sm" className="justify-self-start">Enregistrer</SubmitButton>
    </ActionForm>
  );
}

export default async function TestimonialsAdmin() {
  const supabase = await createClient();
  const [{ data: items }, { data: countries }] = await Promise.all([
    supabase.from("testimonials").select("*").order("sort_order"),
    supabase.from("countries").select("id, name").order("sort_order"),
  ]);
  return (
    <>
      <PageHeader title="Témoignages" description="Affichés en carrousel sur l'accueil." />
      <div className="grid gap-3">
        {items?.map((t, i) => (
          <details key={t.id} className="rounded-2xl border bg-card p-4 shadow-soft">
            <summary className="flex cursor-pointer items-center gap-2">
              <span className="flex-1 truncate font-medium">{t.author_name} — « {t.quote.fr.slice(0, 70)}… »</span>
              {!t.is_published && <Badge variant="outline">Masqué</Badge>}
              <ActionButton size="icon" variant="ghost" aria-label="Monter" disabled={i === 0} run={moveSimple.bind(null, "testimonials", t.id, -1)}><ArrowUp /></ActionButton>
              <ActionButton size="icon" variant="ghost" aria-label="Descendre" disabled={i === items.length - 1} run={moveSimple.bind(null, "testimonials", t.id, 1)}><ArrowDown /></ActionButton>
              <ActionButton size="icon" variant="ghost" className="text-destructive" aria-label="Supprimer" confirmText="Supprimer ce témoignage ?" run={deleteTestimonial.bind(null, t.id)}><Trash2 /></ActionButton>
            </summary>
            <div className="mt-4"><TestimonialForm t={t} countries={countries ?? []} /></div>
          </details>
        ))}
      </div>
      <Panel title="Ajouter un témoignage" className="mt-6">
        <TestimonialForm countries={countries ?? []} />
      </Panel>
    </>
  );
}
