"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main id="contenu" className="container-page flex min-h-[70svh] flex-col items-start justify-center gap-4 py-24">
      <h1 className="text-3xl font-semibold">Une erreur est survenue</h1>
      <p className="text-muted-foreground">Merci de réessayer. Si le problème persiste, contactez-nous sur WhatsApp.</p>
      <Button onClick={reset}>Réessayer</Button>
    </main>
  );
}
