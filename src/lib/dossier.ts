import type { DossierStep } from "@/types/database";

/** Progression globale : étapes terminées / étapes applicables (hors « non applicable »). */
export function dossierProgress(steps: Pick<DossierStep, "status">[]) {
  const applicable = steps.filter((s) => s.status !== "skipped");
  if (!applicable.length) return 0;
  return Math.round((applicable.filter((s) => s.status === "completed").length / applicable.length) * 100);
}
