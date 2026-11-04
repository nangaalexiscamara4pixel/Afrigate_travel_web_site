import { connection } from "next/server";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { LogOut } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { WhatsAppFab } from "@/components/layout/whatsapp-fab";
import { NotificationsBell } from "@/components/client/notifications-bell";
import { requireClient } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { signOut } from "@/app/actions/auth";

export const metadata: Metadata = { title: "Espace client", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ClientLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  await connection(); // toujours rendu à la requête (session, données privées)
  if (!isSupabaseConfigured) {
    return (
      <main id="contenu" className="container-page py-24">
        <h1 className="text-3xl font-semibold">Espace client</h1>
        <p className="mt-4 text-muted-foreground">L&apos;espace client sera accessible dès que la base de données sera configurée.</p>
      </main>
    );
  }
  const profile = await requireClient();
  const supabase = await createClient();
  const { data: notifications } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return (
    <div className="min-h-svh">
      <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between gap-3">
          <Link href="/espace-client" aria-label="Mon espace">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <NotificationsBell items={notifications ?? []} />
            <ThemeToggle />
            <form action={signOut}>
              <button className="flex h-11 items-center gap-2 rounded-full px-3 text-sm hover:bg-muted" aria-label="Se déconnecter">
                <LogOut className="size-4" /> <span className="max-sm:hidden">Déconnexion</span>
              </button>
            </form>
          </div>
        </div>
      </header>
      <main id="contenu" className="container-page py-8">
        {children}
      </main>
      <WhatsAppFab />
    </div>
  );
}
