"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
import { getPathname, useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { StaticGlobe } from "./static-globe";
import type { GlobeCountry } from "./globe-scene";

const GlobeScene = dynamic(() => import("./globe-scene"), { ssr: false });

/** Vrai si l'appareil peut afficher la 3D sans pénaliser l'expérience. */
function canRender3D(): boolean {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (!window.matchMedia("(min-width: 1024px) and (pointer: fine)").matches) return false;
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if ((nav.hardwareConcurrency ?? 4) < 4) return false;
  if ((nav.deviceMemory ?? 8) < 4) return false;
  if (nav.connection?.saveData) return false;
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

type Props = {
  countries: GlobeCountry[];
  active: string | null;
  onActiveChange: (slug: string | null) => void;
  discoverLabel: string;
  originLabel: string;
  className?: string;
};

export function HeroGlobe({ className, ...props }: Props) {
  const [use3D, setUse3D] = useState(false);
  const [ready, setReady] = useState(false);
  const router = useRouter();
  const locale = useLocale();

  useEffect(() => {
    if (!canRender3D()) return;
    // Laisse d'abord s'afficher le titre (LCP), puis charge la 3D
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 600));
    const id = idle(() => setUse3D(true));
    return () => (window.cancelIdleCallback ?? window.clearTimeout)(id as number);
  }, []);

  return (
    <div className={cn("relative", className)}>
      <StaticGlobe
        className={cn(
          "absolute inset-[10%] transition-opacity duration-1000",
          ready ? "opacity-0" : "opacity-100",
        )}
      />
      {use3D && (
        <div className={cn("absolute inset-0 transition-opacity duration-1000", ready ? "opacity-100" : "opacity-0")}>
          <GlobeScene
            {...props}
            hrefFor={(slug) => getPathname({ href: `/pays/${slug}`, locale })}
            onNavigate={(slug) => router.push(`/pays/${slug}`)}
            onReady={() => setReady(true)}
          />
        </div>
      )}
    </div>
  );
}
