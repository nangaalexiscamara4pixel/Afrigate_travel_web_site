import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { ResetRequestForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Mot de passe oublié", robots: { index: false } };

export default async function ResetPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return (
    <>
      <h1 className="text-2xl font-semibold">Mot de passe oublié</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Indiquez votre e-mail : nous vous envoyons un lien pour choisir un nouveau mot de passe.</p>
      <ResetRequestForm />
    </>
  );
}
