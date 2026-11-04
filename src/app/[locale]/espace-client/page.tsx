import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { Panel } from "@/components/admin/ui";
import { ClientDashboard } from "@/components/client/client-dashboard";

export default async function ClientHome({ searchParams }: { searchParams: Promise<{ dossier?: string }> }) {
  const profile = await requireClient();
  const supabase = await createClient();
  const { data: dossiers } = await supabase.from("dossiers").select("*").order("created_at", { ascending: false });
  const { dossier: wanted } = await searchParams;
  const dossier = dossiers?.find((d) => d.id === wanted) ?? dossiers?.[0];

  if (!dossier) {
    return (
      <Panel>
        <h1 className="text-2xl font-semibold">Bienvenue {profile.full_name}</h1>
        <p className="mt-2 text-muted-foreground">Votre dossier est en cours de création par notre équipe. Revenez bientôt !</p>
      </Panel>
    );
  }

  return <ClientDashboard supabase={supabase} dossier={dossier} dossiers={dossiers ?? []} client={{ id: profile.id, fullName: profile.full_name }} />;
}
