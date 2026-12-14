import { cn } from "@/lib/utils";

/**
 * Drapeaux en SVG (les drapeaux emoji ne s'affichent pas sous Windows).
 * Format 3:2, dessin simplifié suffisant pour des pastilles et cartes.
 */
const stripesV = (colors: string[]) =>
  colors.map((c, i) => <rect key={i} x={(i * 30) / colors.length} y="0" width={30 / colors.length} height="20" fill={c} />);
const stripesH = (colors: string[]) =>
  colors.map((c, i) => <rect key={i} x="0" y={(i * 20) / colors.length} width="30" height={20 / colors.length} fill={c} />);

function star(cx: number, cy: number, r: number, rotate = 0) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = ((i * 36 - 90 + rotate) * Math.PI) / 180;
    const rr = i % 2 === 0 ? r : r * 0.382;
    return `${(cx + rr * Math.cos(a)).toFixed(2)},${(cy + rr * Math.sin(a)).toFixed(2)}`;
  });
  return pts.join(" ");
}

const FLAGS: Record<string, React.ReactNode> = {
  FR: stripesV(["#0055A4", "#FFFFFF", "#EF4135"]),
  BE: stripesV(["#000000", "#FDDA24", "#EF3340"]),
  RO: stripesV(["#002B7F", "#FCD116", "#CE1126"]),
  LU: stripesH(["#EF3340", "#FFFFFF", "#00A1DE"]),
  HU: stripesH(["#CE2939", "#FFFFFF", "#477050"]),
  RU: stripesH(["#FFFFFF", "#0039A6", "#D52B1E"]),
  PL: stripesH(["#FFFFFF", "#DC143C"]),
  BY: (
    <>
      <rect width="30" height="20" fill="#C8313E" />
      <rect y="13.33" width="30" height="6.67" fill="#4AA657" />
      <rect width="3.3" height="20" fill="#FFFFFF" />
      {Array.from({ length: 6 }, (_, i) => (
        <path key={i} d={`M1.65 ${1 + i * 3.3} l1.1 1.65 -1.1 1.65 -1.1 -1.65z`} fill="#C8313E" />
      ))}
    </>
  ),
  // Drapeau carré à l'origine : croix blanche centrée sur fond rouge
  CH: (
    <>
      <rect width="30" height="20" fill="#D52B1E" />
      <rect x="13" y="4" width="4" height="12" fill="#FFFFFF" />
      <rect x="9" y="8" width="12" height="4" fill="#FFFFFF" />
    </>
  ),
  CN: (
    <>
      <rect width="30" height="20" fill="#DE2910" />
      <polygon points={star(5, 5, 3)} fill="#FFDE00" />
      <polygon points={star(10, 2, 1, 23)} fill="#FFDE00" />
      <polygon points={star(12, 4, 1, 45)} fill="#FFDE00" />
      <polygon points={star(12, 7, 1, 0)} fill="#FFDE00" />
      <polygon points={star(10, 9, 1, 23)} fill="#FFDE00" />
    </>
  ),
};

export function Flag({ iso, className, title }: { iso: string; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 30 20"
      className={cn("inline-block h-4 w-6 overflow-hidden rounded-[3px] shadow-[0_0_0_1px_rgb(0_0_0/0.08)]", className)}
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
    >
      {FLAGS[iso.toUpperCase()] ?? <rect width="30" height="20" fill="#ccc" />}
    </svg>
  );
}
