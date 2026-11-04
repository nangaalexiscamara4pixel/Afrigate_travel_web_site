import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ArrowRight, Check, CircleAlert, FileText, Plane, Stamp, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Flag } from "@/components/flag";
import { Logo } from "@/components/layout/logo";
import { demoCountries } from "@/config/countries";

export const metadata: Metadata = { title: "Design system", robots: { index: false } };

const palette = [
  { name: "Orange marque", token: "--brand-orange", hex: "#F7731F", note: "Logo — boutons, accents" },
  { name: "Orange texte", token: "--brand-orange-strong", hex: "#C2510A", note: "Liens et texte orange sur fond clair (AA)" },
  { name: "Ambre", token: "--brand-amber", hex: "#FFB547", note: "Dégradés, reflets, accents en mode sombre" },
  { name: "Bleu marque", token: "--brand-navy", hex: "#243E88", note: "Bannière — titres, surfaces" },
  { name: "Bleu nuit", token: "--brand-night", hex: "#0A1630", note: "Fond du mode sombre, hero" },
  { name: "Blanc cassé", token: "--brand-ivory", hex: "#FAF7F2", note: "Fond du mode clair" },
];

const journey = [
  { icon: GraduationCap, label: "Admission" },
  { icon: Stamp, label: "Visa" },
  { icon: Plane, label: "Départ" },
];

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5">
      <h2 className="text-2xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default async function DesignSystemPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <main className="container-page space-y-16 pt-28 pb-10">
      <div className="flex items-center gap-4">
        <Logo />
      </div>

      <div className="space-y-3">
        <Badge variant="todo">Étape 1 — fondations</Badge>
        <h1 className="text-4xl font-semibold sm:text-5xl">Design system</h1>
        <p className="max-w-2xl text-muted-foreground">
          Couleurs, typographie et composants de base du site. Bascule le thème en haut à droite pour voir le mode sombre.
        </p>
      </div>

      <Section title="Couleurs de marque">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
          {palette.map((c) => (
            <div key={c.token} className="overflow-hidden rounded-2xl border bg-card">
              <div className="h-24" style={{ background: c.hex }} />
              <div className="space-y-0.5 p-4">
                <p className="font-medium">{c.name}</p>
                <p className="font-mono text-xs text-muted-foreground">
                  {c.hex} · {c.token}
                </p>
                <p className="text-xs text-muted-foreground">{c.note}</p>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Accents des pays (issus des drapeaux)">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {demoCountries.map((c) => (
            <div
              key={c.slug}
              className="flex items-center gap-3 rounded-2xl border bg-card p-3"
              style={{ boxShadow: `inset 4px 0 0 ${c.accent}` }}
            >
              <Flag iso={c.iso} className="h-6 w-9" />
              <span className="flex-1 font-medium">{c.name}</span>
              <span className="size-5 rounded-full" style={{ background: c.accent }} />
              {c.accentAlt && <span className="size-5 rounded-full" style={{ background: c.accentAlt }} />}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Typographie">
        <div className="space-y-4 rounded-2xl border bg-card p-6">
          <p className="text-xs tracking-[0.2em] text-highlight uppercase">Clash Display — titres</p>
          <p className="font-display text-5xl font-semibold sm:text-6xl">
            Votre voyage, <span className="text-gradient-brand">notre mission</span>
          </p>
          <p className="font-display text-3xl font-semibold">Étudier en France — Titre de section</p>
          <p className="font-display text-xl font-medium">Procédure d&apos;admission — sous-titre</p>
          <hr />
          <p className="text-xs tracking-[0.2em] text-highlight uppercase">Inter — texte</p>
          <p className="max-w-2xl text-lg">
            Texte d&apos;introduction en 18 px : de l&apos;admission au départ, un accompagnement clair et rassurant.
          </p>
          <p className="max-w-2xl">
            Texte courant en 16 px. Les paragraphes restent courts et lisibles sur téléphone, avec un contraste conforme
            aux recommandations d&apos;accessibilité (WCAG AA).
          </p>
          <p className="text-sm text-muted-foreground">Texte secondaire en 14 px pour les légendes et précisions.</p>
        </div>
      </Section>

      <Section title="Boutons">
        <div className="flex flex-wrap items-center gap-3">
          <Button>
            Poser une question <ArrowRight />
          </Button>
          <Button variant="secondary">Prendre rendez-vous</Button>
          <Button variant="outline">Découvrir</Button>
          <Button variant="ghost">Annuler</Button>
          <Button variant="whatsapp">Répondre sur WhatsApp</Button>
          <Button variant="link">En savoir plus</Button>
          <Button size="sm">Petit</Button>
          <Button size="lg">Grand</Button>
        </div>
      </Section>

      <Section title="Statuts (questions, documents, dossiers)">
        <div className="flex flex-wrap gap-2">
          <Badge>Nouvelle</Badge>
          <Badge variant="secondary">En cours</Badge>
          <Badge variant="success">
            <Check /> Validé
          </Badge>
          <Badge variant="warning">
            <CircleAlert /> À corriger
          </Badge>
          <Badge variant="destructive">Refusé</Badge>
          <Badge variant="outline">Manquant</Badge>
          <Badge variant="todo">[À COMPLÉTER]</Badge>
        </div>
      </Section>

      <Section title="Formulaires">
        <div className="grid max-w-xl gap-3">
          <label className="grid gap-1.5 text-sm font-medium">
            Nom complet
            <Input placeholder="Ex. Mariama Diallo" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            E-mail
            <Input type="email" placeholder="vous@exemple.com" aria-invalid />
            <span className="text-xs font-normal text-destructive">Adresse e-mail invalide</span>
          </label>
        </div>
      </Section>

      <Section title="Cartes et verre dépoli">
        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader>
              <CardTitle>Carte standard</CardTitle>
              <CardDescription>Contenus, FAQ, informations.</CardDescription>
            </CardHeader>
            <CardContent className="text-sm">
              <FileText className="mb-2 size-5 text-highlight" /> Liste des documents requis.
            </CardContent>
          </Card>
          <div className="bg-gradient-night dark relative overflow-hidden rounded-2xl p-6 text-foreground md:col-span-2">
            <div className="absolute -top-10 -right-10 size-48 rounded-full bg-orange/40 blur-3xl" />
            <div className="glass relative rounded-2xl p-6">
              <p className="text-sm text-muted-foreground">Le parcours</p>
              <ol className="mt-4 flex items-center gap-2 sm:gap-4">
                {journey.map(({ icon: Icon, label }, i) => (
                  <li key={label} className="flex items-center gap-2 sm:gap-4">
                    <span className="flex items-center gap-2 font-display font-semibold">
                      <span className="flex size-10 items-center justify-center rounded-full bg-orange text-night">
                        <Icon className="size-5" />
                      </span>
                      {label}
                    </span>
                    {i < journey.length - 1 && <span className="h-px w-6 border-t border-dashed border-white/40 sm:w-12" />}
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </Section>
    </main>
  );
}
