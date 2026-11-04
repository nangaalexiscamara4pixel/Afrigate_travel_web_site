import type { Metadata } from "next";
import { Plus } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader } from "@/components/admin/ui";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/form-controls";
import { Flag } from "@/components/flag";
import { dossierProgress } from "@/lib/dossier";

export const metadata: Metadata = { title: "Candidats & dossiers" };

const STATUS = { active: "En cours", completed: "Terminé", cancelled: "Annulé" } as const;

export default async function DossiersPage({ searchParams }: { searchParams: Promise<{ pays?: string; statut?: string; q?: string }> }) {
  const { pays, statut, q } = await searchParams;
  const supabase = await createClient();
  const { data: countries } = await supabase.from("countries").select("id, slug, name, iso_code").order("sort_order");

  let query = supabase.from("dossiers").select("*").order("created_at", { ascending: false }).limit(300);
  const country = countries?.find((c) => c.slug === pays);
  if (country) query = query.eq("country_id", country.id);
  if (statut && statut in STATUS) query = query.eq("status", statut as keyof typeof STATUS);
  const { data: dossiers } = await query;

  const clientIds = [...new Set((dossiers ?? []).map((d) => d.client_id))];
  const ids = (dossiers ?? []).map((d) => d.id);
  const [{ data: clients }, { data: steps }, { data: pendingDocs }] = await Promise.all([
    clientIds.length ? supabase.from("profiles").select("id, full_name, email").in("id", clientIds) : Promise.resolve({ data: [] }),
    ids.length ? supabase.from("dossier_steps").select("*").in("dossier_id", ids) : Promise.resolve({ data: [] }),
    ids.length ? supabase.from("dossier_documents").select("dossier_id").in("dossier_id", ids).eq("status", "received") : Promise.resolve({ data: [] }),
  ]);
  const clientById = new Map((clients ?? []).map((c) => [c.id, c]));
  const countryById = new Map((countries ?? []).map((c) => [c.id, c]));
  const needle = q?.toLowerCase().trim();
  const rows = (dossiers ?? []).filter((d) => {
    if (!needle) return true;
    const c = clientById.get(d.client_id);
    return [c?.full_name, c?.email, d.institution, d.program].some((x) => x?.toLowerCase().includes(needle));
  });

  return (
    <>
      <PageHeader
        title="Candidats & dossiers"
        description="Candidats sous contrat : création du compte, suivi des étapes et des documents."
        actions={
          <Button asChild>
            <Link href="/admin/dossiers/nouveau">
              <Plus /> Nouveau candidat
            </Link>
          </Button>
        }
      />
      <form className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border bg-card p-4">
        <label className="grid gap-1 text-sm">
          Recherche
          <Input name="q" defaultValue={q} placeholder="Nom, e-mail, établissement…" className="w-64" />
        </label>
        <label className="grid gap-1 text-sm">
          Pays
          <Select name="pays" defaultValue={pays ?? ""} className="w-44">
            <option value="">Tous</option>
            {countries?.map((c) => <option key={c.id} value={c.slug}>{c.name.fr}</option>)}
          </Select>
        </label>
        <label className="grid gap-1 text-sm">
          Statut
          <Select name="statut" defaultValue={statut ?? ""} className="w-40">
            <option value="">Tous</option>
            {Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </Select>
        </label>
        <Button type="submit" variant="secondary">Filtrer</Button>
      </form>

      {!rows.length ? (
        <EmptyState>Aucun dossier. Créez le premier candidat avec « Nouveau candidat ».</EmptyState>
      ) : (
        <ul className="grid gap-2">
          {rows.map((d) => {
            const c = clientById.get(d.client_id);
            const country = countryById.get(d.country_id);
            const progress = dossierProgress((steps ?? []).filter((s) => s.dossier_id === d.id));
            const toReview = (pendingDocs ?? []).filter((x) => x.dossier_id === d.id).length;
            return (
              <li key={d.id}>
                <Link href={`/admin/dossiers/${d.id}`} className="grid gap-3 rounded-2xl border bg-card p-4 hover:border-orange/50 sm:grid-cols-[1fr_200px_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="flex items-center gap-2 font-semibold">
                      {country && <Flag iso={country.iso_code} className="h-3.5 w-5" />} {c?.full_name || c?.email}
                    </p>
                    <p className="truncate text-sm text-muted-foreground">{[d.institution, d.program, d.intake].filter(Boolean).join(" · ") || country?.name.fr}</p>
                  </div>
                  <div className="grid gap-1">
                    <div className="h-2 overflow-hidden rounded-full bg-muted">
                      <div className="h-full rounded-full bg-orange" style={{ width: `${progress}%` }} />
                    </div>
                    <span className="text-xs text-muted-foreground">{progress} %</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {toReview > 0 && <Badge variant="warning">{toReview} à vérifier</Badge>}
                    <Badge variant={d.status === "active" ? "default" : "secondary"}>{STATUS[d.status]}</Badge>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
