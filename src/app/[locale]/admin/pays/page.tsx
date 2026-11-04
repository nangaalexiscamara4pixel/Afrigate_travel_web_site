import type { Metadata } from "next";
import { ArrowDown, ArrowUp, ExternalLink, Pencil, Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader } from "@/components/admin/ui";
import { ActionButton } from "@/components/admin/action-form";
import { Button } from "@/components/ui/button";
import { Flag } from "@/components/flag";
import { moveCountry, toggleCountry } from "@/app/actions/admin-content";

export const metadata: Metadata = { title: "Pays & contenus" };

export default async function CountriesAdmin() {
  const supabase = await createClient();
  const { data: countries } = await supabase.from("countries").select("*").order("sort_order").order("created_at");

  return (
    <>
      <PageHeader
        title="Pays & contenus"
        description="Chaque pays est indépendant : sections, étapes, documents, FAQ et suivi de dossier propres."
        actions={
          <Button asChild>
            <Link href="/admin/pays/nouveau">
              <Plus /> Ajouter un pays
            </Link>
          </Button>
        }
      />
      <ul className="grid gap-2">
        {countries?.map((c, i) => (
          <li key={c.id} className="flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3 shadow-soft">
            <span className="h-10 w-1.5 rounded-full" style={{ background: c.accent_color }} aria-hidden />
            <Flag iso={c.iso_code} className="h-6 w-9" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{c.name.fr}</p>
              <p className="text-xs text-muted-foreground">/pays/{c.slug}</p>
            </div>
            <ActionButton size="sm" variant={c.is_active ? "secondary" : "outline"} run={toggleCountry.bind(null, c.id, !c.is_active)}>
              {c.is_active ? "Actif" : "Désactivé"}
            </ActionButton>
            <ActionButton size="icon" variant="ghost" aria-label="Monter" disabled={i === 0} run={moveCountry.bind(null, c.id, -1)}>
              <ArrowUp />
            </ActionButton>
            <ActionButton size="icon" variant="ghost" aria-label="Descendre" disabled={i === countries.length - 1} run={moveCountry.bind(null, c.id, 1)}>
              <ArrowDown />
            </ActionButton>
            <Button asChild size="sm" variant="outline">
              <Link href={`/admin/pays/${c.id}`}>
                <Pencil /> Modifier
              </Link>
            </Button>
            <Button asChild size="icon" variant="ghost" aria-label="Voir la page">
              <a href={`/pays/${c.slug}`} target="_blank" rel="noreferrer">
                <ExternalLink />
              </a>
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}
