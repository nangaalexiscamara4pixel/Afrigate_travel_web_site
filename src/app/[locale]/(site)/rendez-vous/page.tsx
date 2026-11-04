import { connection } from "next/server";
import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { MessageCircleQuestion } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { BookingForm } from "@/components/forms/booking-form";
import { SplitText } from "@/components/motion/split-text";
import { Alert } from "@/components/ui/form-controls";
import { getHomeContent } from "@/lib/content/home";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAvailableSlots } from "@/lib/booking/server";

export const metadata: Metadata = {
  title: "Prendre rendez-vous",
  description: "Réservez un appel téléphonique ou une visio avec un conseiller AFRIGATE TRAVEL.",
  alternates: { canonical: "/rendez-vous" },
};
// Les créneaux changent en permanence : page rendue à chaque visite
export const dynamic = "force-dynamic";

export default async function BookingPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  await connection(); // créneaux toujours à jour
  const { countries } = await getHomeContent(locale);
  const configured = isSupabaseConfigured && Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
  const slots = configured ? (await getAvailableSlots()).slots : [];

  return (
    <main>
      <section className="bg-gradient-night dark pt-36 pb-28 text-foreground">
        <div className="container-page">
          <p className="text-xs font-semibold tracking-[0.22em] text-amber uppercase">Rendez-vous</p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-6xl">
            <SplitText text="Parlons de votre projet" />
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Réservez un appel téléphonique ou une visio avec un conseiller. Les horaires s&apos;affichent dans votre fuseau horaire.
          </p>
        </div>
      </section>
      <div className="container-page -mt-16 grid gap-5 pb-16">
        <Alert variant="info" className="bg-card">
          <MessageCircleQuestion className="mr-2 inline size-4" />
          Conseil : posez d&apos;abord votre question{" "}
          <Link href="/contact" className="font-semibold underline">
            via le formulaire
          </Link>{" "}
          — l&apos;appel n&apos;en sera que plus utile.
        </Alert>
        {configured ? (
          <BookingForm slots={slots} countries={countries.map((c) => ({ slug: c.slug, name: c.name }))} />
        ) : (
          <Alert variant="warning">La prise de rendez-vous sera disponible dès que la base de données sera configurée.</Alert>
        )}
      </div>
    </main>
  );
}
