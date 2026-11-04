import { cn } from "@/lib/utils";

/**
 * Globe léger en CSS (texture 47 Ko) : affiché sur mobile, sur les appareils modestes,
 * pendant le chargement de la 3D, et immobile si les animations sont réduites.
 */
export function StaticGlobe({ className }: { className?: string }) {
  return (
    <div className={cn("relative aspect-square", className)} aria-hidden>
      {/* halo atmosphérique */}
      <div className="absolute -inset-[6%] rounded-full bg-[radial-gradient(circle,rgb(79_141_255/0.45)_55%,transparent_70%)] blur-2xl" />
      <div
        className="globe-spin absolute inset-0 overflow-hidden rounded-full"
        style={{
          backgroundImage: "url(/textures/earth-day-small.webp)",
          backgroundSize: "200% 100%",
          backgroundPosition: "38% 0",
        }}
      >
        {/* ombrage jour / nuit et liseré bleuté */}
        <div className="absolute inset-0 rounded-full shadow-[inset_-28px_-12px_60px_rgb(5_10_25/0.9),inset_8px_6px_24px_rgb(130_180_255/0.35)]" />
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_28%,rgb(255_255_255/0.18),transparent_45%)]" />
      </div>
    </div>
  );
}
