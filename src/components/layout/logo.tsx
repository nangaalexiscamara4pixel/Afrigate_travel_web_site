import Image from "next/image";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

/** Symbole (globe + avion) suivi du nom en Clash Display — lisible en clair comme en sombre. */
export function Logo({ className, withText = true }: { className?: string; withText?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <Image src="/brand/logo-mark.png" alt={withText ? "" : siteConfig.name} width={40} height={40} priority className="size-10" />
      {withText && (
        <span className="font-display text-lg font-semibold leading-none tracking-wide">
          <span className="text-orange">AFRIGATE</span> <span className="text-foreground">TRAVEL</span>
        </span>
      )}
    </span>
  );
}
