"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { Logo } from "@/components/layout/logo";
import { Magnetic } from "@/components/motion/magnetic";
import { cn } from "@/lib/utils";

const links = [
  { href: "/#destinations", key: "destinations" },
  { href: "/#parcours", key: "journey" },
  { href: "/a-propos", key: "agency" },
  { href: "/contact", key: "contact" },
] as const;

export function SiteHeader() {
  const t = useTranslations("nav");
  const tc = useTranslations("common");
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  // Barre toujours bleu nuit avec texte clair : lisible sur toutes les sections, en thème clair comme sombre
  return (
    <header className="dark fixed inset-x-0 top-0 z-40 text-foreground">
      <div
        className={cn(
          "container-page border border-white/10 bg-night/85 backdrop-blur-xl mt-3 flex h-16 items-center justify-between gap-4 rounded-full transition-all duration-500 ease-(--ease-out-expo)",
          scrolled ? "max-w-6xl shadow-soft" : "max-w-7xl",
        )}
      >
        <Link href="/" aria-label="AFRIGATE TRAVEL — accueil" className="shrink-0">
          <Logo />
        </Link>

        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-1">
            {links.map((l) => (
              <li key={l.key}>
                <Link
                  href={l.href}
                  className="rounded-full px-4 py-2 text-sm font-medium text-white/90 transition-colors hover:bg-white/10 hover:text-amber"
                >
                  {t(l.key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-1">
          <ThemeToggle />
          <Magnetic className="hidden sm:block">
            <Button asChild size="sm">
              <Link href="/contact">{t("ask")}</Link>
            </Button>
          </Magnetic>
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? tc("closeMenu") : tc("openMenu")}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X /> : <Menu />}
          </Button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="menu-mobile"
            aria-label="Navigation mobile"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.25 }}
            className="mx-4 mt-2 rounded-3xl border border-white/10 bg-night/95 p-3 shadow-soft backdrop-blur-xl sm:mx-6 lg:hidden"
          >
            <ul className="grid gap-1">
              {links.map((l) => (
                <li key={l.key}>
                  <Link href={l.href} className="block rounded-2xl px-4 py-3 text-base font-medium text-white/90 hover:bg-white/10 hover:text-amber">
                    {t(l.key)}
                  </Link>
                </li>
              ))}
              <li className="mt-2 grid gap-2 sm:hidden">
                <Button asChild>
                  <Link href="/contact">{t("ask")}</Link>
                </Button>
              </li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
