import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="contenu" className="bg-gradient-night dark flex min-h-svh flex-col items-center justify-center gap-6 px-4 text-center text-foreground">
      <Image src="/brand/logo-mark.png" alt="" width={120} height={120} className="animate-[spin_30s_linear_infinite] motion-reduce:animate-none" />
      <p className="font-display text-7xl font-semibold text-gradient-brand">404</p>
      <h1 className="text-2xl font-semibold">Cette destination n&apos;existe pas (encore)</h1>
      <p className="max-w-md text-muted-foreground">La page demandée est introuvable. Revenez à l&apos;accueil pour découvrir nos 9 destinations.</p>
      <Button asChild size="lg">
        <Link href="/">Retour à l&apos;accueil</Link>
      </Button>
    </main>
  );
}
