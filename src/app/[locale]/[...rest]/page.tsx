import { notFound } from "next/navigation";

/** Toute URL inconnue affiche la page 404 traduite (src/app/[locale]/not-found.tsx). */
export default function CatchAll() {
  notFound();
}
