import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { SignInForm } from "@/components/forms/auth-forms";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ suite?: string; erreur?: string }>;
}) {
  setRequestLocale((await params).locale);
  const { suite, erreur } = await searchParams;
  return (
    <>
      <h1 className="text-2xl font-semibold">Connexion</h1>
      <p className="mt-1 mb-6 text-sm text-muted-foreground">Espace client et espace administrateur.</p>
      <SignInForm next={suite} linkError={erreur === "lien"} />
    </>
  );
}
