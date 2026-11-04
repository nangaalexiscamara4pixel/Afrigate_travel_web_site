import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowLeft, Eye } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { ClientDashboard } from "@/components/client/client-dashboard";

export const metadata: Metadata = { title: "Aperçu espace client" };

/** L'espace client d'un candidat, tel qu'il le voit, en lecture seule (le layout admin vérifie le rôle). */
export default async function ClientPreview({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: dossier } = await supabase.from("dossiers").select("*").eq("id", id).maybeSingle();
  if (!dossier) notFound();
  const { data: client } = await supabase.from("profiles").select("id, full_name").eq("id", dossier.client_id).single();

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange/40 bg-accent px-4 py-3 text-sm text-accent-foreground">
        <span className="flex items-center gap-2 font-medium">
          <Eye className="size-4" /> Aperçu de l&apos;espace de {client?.full_name ?? "ce candidat"} — lecture seule
        </span>
        <Link href={`/admin/dossiers/${id}`} className="inline-flex items-center gap-1 font-semibold underline underline-offset-2">
          <ArrowLeft className="size-4" /> Retour au dossier
        </Link>
      </div>
      <ClientDashboard supabase={supabase} dossier={dossier} dossiers={[dossier]} client={{ id: dossier.client_id, fullName: client?.full_name ?? null }} preview />
    </>
  );
}
