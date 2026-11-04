import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { CountryForm } from "@/components/admin/country-form";
import { ItemList } from "@/components/admin/item-list";
import { Button } from "@/components/ui/button";
import { ENTITIES, type EntityKey } from "@/config/admin-entities";

export const metadata: Metadata = { title: "Modifier un pays" };

const ORDER: EntityKey[] = ["section", "step", "document", "faq", "stage"];

export default async function EditCountry({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: country } = await supabase.from("countries").select("*").eq("id", id).maybeSingle();
  if (!country) notFound();

  const lists = await Promise.all(
    ORDER.map(async (k) => {
      const def = ENTITIES[k];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let q = supabase.from(def.table as any).select("*").eq("country_id", id);
      if (def.scope) q = q.order(def.scope);
      const { data } = await q.order("sort_order");
      return [k, (data ?? []) as unknown as (Record<string, unknown> & { id: string })[]] as const;
    }),
  );

  return (
    <>
      <Link href="/admin/pays" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Tous les pays
      </Link>
      <PageHeader
        title={country.name.fr}
        description="Les modifications sont visibles sur le site en quelques secondes."
        actions={
          <Button asChild variant="outline">
            <a href={`/pays/${country.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink /> Voir la page
            </a>
          </Button>
        }
      />
      <nav aria-label="Sections de l'édition" className="mb-5 flex flex-wrap gap-2 text-sm">
        {["Général", ...ORDER.map((k) => ENTITIES[k].title)].map((t, i) => (
          <a key={t} href={`#bloc-${i}`} className="rounded-full border px-3 py-1.5 hover:bg-muted">{t}</a>
        ))}
      </nav>
      <div className="grid gap-6">
        <div id="bloc-0" className="scroll-mt-20">
          <Panel title="Informations générales">
            <CountryForm country={country} />
          </Panel>
        </div>
        {lists.map(([k, rows], i) => (
          <div key={k} id={`bloc-${i + 1}`} className="scroll-mt-20">
            <Panel title={ENTITIES[k].title}>
              <ItemList kind={k} countryId={id} rows={rows} />
            </Panel>
          </div>
        ))}
      </div>
    </>
  );
}
