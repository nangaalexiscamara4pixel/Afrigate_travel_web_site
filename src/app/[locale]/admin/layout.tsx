import { connection } from "next/server";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { AdminShell } from "@/components/admin/admin-shell";
import { requireStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = { title: { default: "Administration", template: "%s · Admin AFRIGATE" }, robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AdminLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  await connection(); // toujours rendu à la requête (session, données privées)

  if (!isSupabaseConfigured) {
    return (
      <main id="contenu" className="container-page py-24">
        <h1 className="text-3xl font-semibold">Espace administrateur</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          Supabase n&apos;est pas encore configuré : renseignez les clés dans <code>.env.local</code> puis exécutez les
          migrations (voir le README, section « Brancher Supabase »).
        </p>
      </main>
    );
  }

  const profile = await requireStaff();
  const supabase = await createClient();
  const { count } = await supabase.from("questions").select("id", { count: "exact", head: true }).eq("status", "new");

  return (
    <AdminShell user={{ name: profile.full_name || profile.email || "", role: profile.role as "super_admin" | "counselor" }} counts={{ questions: count ?? 0 }}>
      {children}
    </AdminShell>
  );
}
