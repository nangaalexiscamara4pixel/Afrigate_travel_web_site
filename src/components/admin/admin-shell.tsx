"use client";

import { useState } from "react";
import Image from "next/image";
import {
  BarChart3,
  CalendarDays,
  Clock,
  FolderKanban,
  Globe2,
  HelpCircle,
  Inbox,
  LogOut,
  Menu,
  MessageSquareQuote,
  Settings,
  Sigma,
  Users,
  X,
} from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { signOut } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Tableau de bord", icon: BarChart3, exact: true },
  { href: "/admin/questions", label: "Questions", icon: Inbox, badge: "questions" },
  { href: "/admin/rendez-vous", label: "Rendez-vous", icon: CalendarDays },
  { href: "/admin/disponibilites", label: "Disponibilités", icon: Clock },
  { href: "/admin/dossiers", label: "Candidats & dossiers", icon: FolderKanban },
  { href: "/admin/pays", label: "Pays & contenus", icon: Globe2 },
  { href: "/admin/temoignages", label: "Témoignages", icon: MessageSquareQuote },
  { href: "/admin/faq", label: "FAQ générale", icon: HelpCircle },
  { href: "/admin/chiffres", label: "Chiffres clés", icon: Sigma },
  { href: "/admin/equipe", label: "Équipe", icon: Users, superAdmin: true },
  { href: "/admin/reglages", label: "Réglages", icon: Settings, superAdmin: true },
] as const;

export function AdminShell({
  children,
  user,
  counts,
}: {
  children: React.ReactNode;
  user: { name: string; role: "super_admin" | "counselor" };
  counts: { questions: number };
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => !("superAdmin" in n) || user.role === "super_admin");

  const nav = (
    <nav aria-label="Administration" className="grid gap-1">
      {items.map((n) => {
        const active = "exact" in n ? pathname === n.href : pathname.startsWith(n.href);
        const Icon = n.icon;
        return (
          <Link
            key={n.href}
            href={n.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "bg-orange text-night" : "text-white/75 hover:bg-white/10 hover:text-white",
            )}
          >
            <Icon className="size-4.5" />
            <span className="flex-1">{n.label}</span>
            {"badge" in n && counts.questions > 0 && (
              <span className={cn("rounded-full px-2 text-xs font-semibold", active ? "bg-night text-white" : "bg-orange text-night")}>
                {counts.questions}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[260px_1fr]">
      <aside
        className={cn(
          "bg-gradient-night fixed inset-y-0 left-0 z-50 flex w-72 flex-col gap-6 p-4 text-white transition-transform lg:sticky lg:top-0 lg:h-svh lg:w-auto lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex items-center justify-between">
          <Link href="/admin" className="flex items-center gap-2">
            <Image src="/brand/logo-mark.png" alt="" width={36} height={36} />
            <span className="font-display text-sm font-semibold tracking-wide">
              <span className="text-orange">AFRIGATE</span> ADMIN
            </span>
          </Link>
          <button className="lg:hidden" onClick={() => setOpen(false)} aria-label="Fermer le menu">
            <X className="size-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">{nav}</div>
        <div className="grid gap-2 border-t border-white/10 pt-4 text-sm">
          <p className="px-3 text-white/60">
            {user.name}
            <br />
            <span className="text-xs">{user.role === "super_admin" ? "Super-admin" : "Conseiller·ère"}</span>
          </p>
          <div className="flex items-center gap-1 px-1">
            <Link href="/" className="flex-1 rounded-lg px-2 py-2 text-white/70 hover:bg-white/10 hover:text-white">
              Voir le site
            </Link>
            <form action={signOut}>
              <button className="flex items-center gap-2 rounded-lg px-2 py-2 text-white/70 hover:bg-white/10 hover:text-white">
                <LogOut className="size-4" /> Déconnexion
              </button>
            </form>
          </div>
        </div>
      </aside>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b bg-background/85 px-4 backdrop-blur lg:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="Ouvrir le menu">
            <Menu className="size-5" />
          </button>
          <span className="text-sm text-muted-foreground max-lg:hidden">Espace administrateur</span>
          <ThemeToggle />
        </header>
        <main id="contenu" className="mx-auto max-w-6xl p-4 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
