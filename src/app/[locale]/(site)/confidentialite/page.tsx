import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: "Politique de confidentialité",
  description: "Comment AFRIGATE TRAVEL collecte, utilise et protège vos données personnelles.",
  alternates: { canonical: "/confidentialite" },
};

/**
 * Modèle de politique de confidentialité (RGPD). Les passages [À COMPLÉTER] dépendent de
 * la situation juridique de l'agence et doivent être validés par un professionnel du droit.
 */
export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  const s = "mt-10 text-2xl font-semibold";
  return (
    <main className="container-page max-w-3xl pt-36 pb-16">
      <Badge variant="todo">Modèle à faire valider juridiquement</Badge>
      <h1 className="mt-4 text-4xl font-semibold sm:text-5xl">Politique de confidentialité</h1>
      <p className="mt-2 text-sm text-muted-foreground">Dernière mise à jour : [À COMPLÉTER]</p>
      <div className="prose-content mt-8 text-muted-foreground">
        <h2 className={s}>1. Responsable du traitement</h2>
        <p>{siteConfig.name}, [À COMPLÉTER : forme juridique, numéro d&apos;immatriculation (RCCM), adresse], joignable au {siteConfig.phoneDisplay} ou {siteConfig.phoneDisplay2} et à l&apos;adresse e-mail [À COMPLÉTER].</p>

        <h2 className={s}>2. Données collectées</h2>
        <ul>
          <li><strong>Formulaire de question</strong> : nom, e-mail, numéro WhatsApp, pays de destination, niveau d&apos;études, question, canal de réponse préféré.</li>
          <li><strong>Prise de rendez-vous</strong> : nom, e-mail, téléphone, pays visé, motif, fuseau horaire.</li>
          <li><strong>Espace client</strong> (candidats sous contrat) : identité, coordonnées, informations de dossier, documents transmis (passeport, diplômes, relevés, photos…), échanges avec l&apos;agence.</li>
          <li><strong>Données techniques</strong> : empreinte chiffrée de l&apos;adresse IP (jamais l&apos;adresse en clair) pour lutter contre les abus, navigateur utilisé.</li>
        </ul>

        <h2 className={s}>3. Finalités et bases légales</h2>
        <ul>
          <li>Répondre à vos questions et organiser les rendez-vous — <em>votre consentement</em>, recueilli dans chaque formulaire.</li>
          <li>Accompagner votre projet (admission, visa, départ) — <em>exécution du contrat</em> signé avec l&apos;agence.</li>
          <li>Sécuriser le site (limitation des envois abusifs) — <em>intérêt légitime</em>.</li>
        </ul>

        <h2 className={s}>4. Destinataires</h2>
        <p>Vos données sont accessibles uniquement à l&apos;équipe d&apos;AFRIGATE TRAVEL. Dans le cadre de votre dossier, certaines pièces sont transmises, avec votre accord, aux établissements et autorités consulaires concernés. Prestataires techniques : Supabase (hébergement de la base de données et des fichiers), Vercel (hébergement du site), Resend (envoi des e-mails) [À COMPLÉTER : régions d&apos;hébergement retenues].</p>

        <h2 className={s}>5. Durées de conservation</h2>
        <ul>
          <li>Questions et rendez-vous sans suite : [À COMPLÉTER, ex. 12 mois] puis suppression.</li>
          <li>Dossiers clients : durée du contrat, puis [À COMPLÉTER] ans.</li>
        </ul>

        <h2 className={s}>6. Sécurité</h2>
        <p>Les documents sont stockés dans des espaces privés, accessibles uniquement via des liens temporaires. Chaque candidat n&apos;a accès qu&apos;à son propre dossier. Les communications sont chiffrées (HTTPS).</p>

        <h2 className={s}>7. Vos droits</h2>
        <p>Vous disposez d&apos;un droit d&apos;accès, de rectification, d&apos;effacement, d&apos;opposition, de limitation et de portabilité de vos données, ainsi que du droit de retirer votre consentement à tout moment. Depuis votre espace client, le bouton « Demander la suppression de mes données » transmet directement votre demande. Vous pouvez aussi nous écrire à [À COMPLÉTER] ou sur WhatsApp au {siteConfig.phoneDisplay} ou {siteConfig.phoneDisplay2}.</p>
        <p>Vous pouvez introduire une réclamation auprès de l&apos;autorité de protection des données compétente [À COMPLÉTER].</p>

        <h2 className={s}>8. Cookies</h2>
        <p>Le site n&apos;utilise que des cookies strictement nécessaires (connexion à l&apos;espace client ou administrateur, préférence de thème). Aucun cookie publicitaire ni de mesure d&apos;audience n&apos;est déposé.</p>
      </div>
    </main>
  );
}
