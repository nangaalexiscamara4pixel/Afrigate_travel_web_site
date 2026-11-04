import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { NewPasswordForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Choisir un mot de passe", robots: { index: false } };

export default async function SetPasswordPage({ params }: { params: Promise<{ locale: string }> }) {
  setRequestLocale((await params).locale);
  return (
    <>
      <h1 className="text-2xl font-semibold">Choisissez votre mot de passe</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Il vous servira à accéder à votre espace AFRIGATE TRAVEL.</p>
      <NewPasswordForm />
    </>
  );
}
