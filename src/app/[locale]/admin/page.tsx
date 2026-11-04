import type { Metadata } from "next";
import { CalendarDays, FolderKanban, Inbox, FileWarning } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { APPOINTMENT_STATUS, PageHeader, Panel, QUESTION_STATUS, StatusBadge } from "@/components/admin/ui";
import { Flag } from "@/components/flag";

export const metadata: Metadata = { title: "Tableau de bord" };

function Bars({ rows }: { rows: { label: React.ReactNode; value: number; key: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="grid gap-2">
      {rows.map((r) => (
        <li key={r.key} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3 text-sm">
          <span className="flex items-center gap-2 truncate">{r.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-muted">
            <span className="block h-full rounded-full bg-orange" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="text-right font-medium tabular-nums">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

export default async function AdminDashboard() {
  const supabase = await createClient();
  const me = await getCurrentProfile();
  const now = new Date();
  const in7 = new Date(now.getTime() + 7 * 86_400_000).toISOString();
  const since30 = new Date(now.getTime() - 30 * 86_400_000).toISOString();

  const [{ data: questions }, { data: upcoming }, { data: dossiers }, { data: steps }, { data: countries }, { count: toReview }] = await Promise.all([
    supabase.from("questions").select("status, country_id, created_at"),
    supabase.from("appointments").select("*").in("status", ["pending", "confirmed"]).gte("starts_at", now.toISOString()).lte("starts_at", in7).order("starts_at"),
    supabase.from("dossiers").select("id, country_id, status"),
    supabase.from("dossier_steps").select("dossier_id, label, status, sort_order").eq("status", "in_progress"),
    supabase.from("countries").select("id, name, iso_code").order("sort_order"),
    supabase.from("dossier_documents").select("id", { count: "exact", head: true }).eq("status", "received"),
  ]);

  const q = questions ?? [];
  const newQ = q.filter((x) => x.status === "new").length;
  const last30 = q.filter((x) => x.created_at >= since30).length;
  const active = (dossiers ?? []).filter((d) => d.status === "active");
  const byCountry = (countries ?? []).map((c) => ({
    key: c.id,
    label: (
      <>
        <Flag iso={c.iso_code} className="h-3 w-4.5" /> {c.name.fr}
      </>
    ),
    value: active.filter((d) => d.country_id === c.id).length,
  }));
  const questionsByCountry = (countries ?? []).map((c) => ({
    key: c.id,
    label: c.name.fr,
    value: q.filter((x) => x.country_id === c.id).length,
  }));
  // étape en cours de chaque dossier actif
  const stageCount = new Map<string, number>();
  for (const s of steps ?? []) {
    if (!active.some((d) => d.id === s.dossier_id)) continue;
    stageCount.set(s.label.fr, (stageCount.get(s.label.fr) ?? 0) + 1);
  }

  const kpis = [
    { label: "Nouvelles questions", value: newQ, sub: `${last30} sur 30 jours`, icon: Inbox, href: "/admin/questions?statut=new" },
    { label: "RDV cette semaine", value: upcoming?.length ?? 0, sub: `${upcoming?.filter((a) => a.status === "pending").length ?? 0} à confirmer`, icon: CalendarDays, href: "/admin/rendez-vous" },
    { label: "Dossiers actifs", value: active.length, sub: `${dossiers?.length ?? 0} au total`, icon: FolderKanban, href: "/admin/dossiers" },
    { label: "Documents à vérifier", value: toReview ?? 0, sub: "déposés par les candidats", icon: FileWarning, href: "/admin/dossiers" },
  ];

  return (
    <>
      <PageHeader title={`Bonjour ${me?.full_name?.split(" ")[0] ?? ""}`} description="Vue d'ensemble de l'activité de l'agence." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Link key={k.label} href={k.href} className="rounded-2xl border bg-card p-5 shadow-soft transition-colors hover:border-orange/50">
            <k.icon className="size-5 text-highlight" />
            <p className="mt-3 font-display text-4xl font-semibold tabular-nums">{k.value}</p>
            <p className="text-sm font-medium">{k.label}</p>
            <p className="text-xs text-muted-foreground">{k.sub}</p>
          </Link>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Panel title="Prochains rendez-vous (7 jours)">
          {!upcoming?.length ? (
            <p className="text-sm text-muted-foreground">Aucun rendez-vous prévu.</p>
          ) : (
            <ul className="grid gap-2">
              {upcoming.slice(0, 6).map((a) => (
                <li key={a.id} className="flex items-center gap-3 text-sm">
                  <span className="w-32 shrink-0 text-muted-foreground tabular-nums">
                    {new Intl.DateTimeFormat("fr-FR", { weekday: "short", day: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Africa/Conakry" }).format(new Date(a.starts_at))}
                  </span>
                  <span className="flex-1 truncate font-medium">{a.full_name}</span>
                  <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Questions par statut">
          <Bars rows={(Object.keys(QUESTION_STATUS) as (keyof typeof QUESTION_STATUS)[]).map((s) => ({ key: s, label: QUESTION_STATUS[s].label, value: q.filter((x) => x.status === s).length }))} />
        </Panel>
        <Panel title="Dossiers actifs par pays">
          <Bars rows={byCountry} />
        </Panel>
        <Panel title="Dossiers par étape en cours">
          {stageCount.size ? (
            <Bars rows={[...stageCount].map(([label, value]) => ({ key: label, label, value }))} />
          ) : (
            <p className="text-sm text-muted-foreground">Aucune étape « en cours » pour l&apos;instant.</p>
          )}
        </Panel>
        <Panel title="Questions par pays souhaité" className="lg:col-span-2">
          <Bars rows={questionsByCountry} />
        </Panel>
      </div>
    </>
  );
}
