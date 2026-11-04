import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = { title: "Mentions légales", alternates: { canonical: "/mentions-legales" } };

export default async function LegalPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const s = "mt-10 text-2xl font-semibold";
  return (
    <main className="container-page max-w-3xl pt-36 pb-16">
      <Badge variant="todo">À compléter</Badge>
      <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">Mentions légales</h1>
      <div className="prose-content mt-8 text-muted-foreground">
        <h2 className={s}>Éditeur du site</h2>
        <p>{siteConfig.name} — [À COMPLÉTER : forme juridique, capital, RCCM, NIF, adresse du siège]. Téléphone : {siteConfig.phoneDisplay} ou {siteConfig.phoneDisplay2}. Responsable de la publication : [À COMPLÉTER].</p>
        <h2 className={s}>Hébergement</h2>
        <p>Site : Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, États-Unis. Base de données et fichiers : Supabase Inc. [À COMPLÉTER : région d&apos;hébergement].</p>
        <h2 className={s}>Propriété intellectuelle</h2>
        <p>Le logo, les textes et les visuels du site sont la propriété d&apos;{siteConfig.name}, sauf mention contraire. Textures de la Terre : NASA (Blue Marble / Black Marble), domaine public.</p>
        <h2 className={s}>Responsabilité</h2>
        <p>Les informations sur les procédures d&apos;admission et de visa sont fournies à titre indicatif et peuvent évoluer ; seules les informations publiées par les établissements et autorités consulaires font foi.</p>
      </div>
    </main>
  );
}
