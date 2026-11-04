import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { CalendarDays, Clock, MapPin, Phone } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { QuestionForm } from "@/components/forms/question-form";
import { SplitText } from "@/components/motion/split-text";
import { Button } from "@/components/ui/button";
import { getHomeContent, getPublicSettings } from "@/lib/content/home";
import { whatsappLink } from "@/config/site";

export const metadata: Metadata = {
  title: "Poser une question",
  description: "Posez votre question sur les études à l'étranger : un conseiller AFRIGATE TRAVEL vous répond par WhatsApp ou par e-mail.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ pays?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const { pays } = await searchParams;
  const [{ countries }, settings] = await Promise.all([getHomeContent(locale), getPublicSettings()]);

  return (
    <main>
      <section className="bg-gradient-night dark pt-36 pb-28 text-foreground">
        <div className="container-page">
          <p className="text-xs font-semibold tracking-[0.22em] text-amber uppercase">Contact</p>
          <h1 className="mt-3 text-4xl font-semibold sm:text-6xl">
            <SplitText text="Posez-nous votre question" />
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            Décrivez votre projet : un conseiller vous répond par WhatsApp ou par e-mail, puis vous pourrez réserver un appel.
          </p>
        </div>
      </section>

      <div className="container-page -mt-16 grid gap-8 pb-16 lg:grid-cols-[1.6fr_1fr]">
        <QuestionForm countries={countries.map((c) => ({ slug: c.slug, name: c.name }))} defaultCountry={pays} />

        <aside className="grid content-start gap-4">
          <div className="rounded-3xl border bg-card p-6 shadow-soft">
            <h2 className="text-xl font-semibold">Besoin d&apos;en parler ?</h2>
            <p className="mt-2 text-sm text-muted-foreground">Après votre question, réservez un appel téléphonique ou une visio avec un conseiller.</p>
            <Button asChild variant="secondary" className="mt-4 w-full">
              <Link href="/rendez-vous">
                <CalendarDays /> Prendre rendez-vous
              </Link>
            </Button>
          </div>
          <div className="grid gap-3 rounded-3xl border bg-card p-6 text-sm shadow-soft">
            {settings.phones.map((p) => (
              <a key={p.whatsapp} href={whatsappLink(undefined, p.whatsapp)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-highlight">
                <Phone className="size-5 text-highlight" /> {p.display} (WhatsApp)
              </a>
            ))}
            <p className="flex items-center gap-3 text-muted-foreground">
              <MapPin className="size-5 text-highlight" /> {settings.address}
            </p>
            <p className="flex items-center gap-3 text-muted-foreground">
              <Clock className="size-5 text-highlight" /> {settings.hours ?? "[À COMPLÉTER] Horaires d'ouverture"}
            </p>
          </div>
        </aside>
      </div>
    </main>
  );
}
