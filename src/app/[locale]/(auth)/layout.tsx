import Image from "next/image";
import { Link } from "@/i18n/navigation";
import { siteConfig } from "@/config/site";

/** Pages d'authentification : carte centrée sur fond nuit. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main id="contenu" className="bg-gradient-night dark flex min-h-svh flex-col items-center justify-center px-4 py-12 text-foreground">
      <Link href="/" className="mb-8">
        <Image src="/brand/logo.png" alt={siteConfig.name} width={220} height={136} priority className="h-auto w-48" />
      </Link>
      <div className="glass w-full max-w-md rounded-3xl p-7 shadow-soft sm:p-9">{children}</div>
    </main>
  );
}
