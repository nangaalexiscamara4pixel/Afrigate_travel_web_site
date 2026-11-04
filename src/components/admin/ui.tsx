import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { AppointmentStatus, DocumentStatus, QuestionStatus, StepStatus } from "@/types/database";

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, className, actions, children }: { title?: string; className?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-2xl border bg-card p-5 shadow-soft", className)}>
      {(title || actions) && (
        <div className="mb-4 flex items-center justify-between gap-3">
          {title && <h2 className="text-lg font-semibold">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">{children}</p>;
}

type V = "default" | "secondary" | "success" | "warning" | "destructive" | "outline";

export const QUESTION_STATUS: Record<QuestionStatus, { label: string; variant: V }> = {
  new: { label: "Nouvelle", variant: "default" },
  in_progress: { label: "En cours", variant: "secondary" },
  answered: { label: "Répondue", variant: "success" },
  archived: { label: "Archivée", variant: "outline" },
};

export const APPOINTMENT_STATUS: Record<AppointmentStatus, { label: string; variant: V }> = {
  pending: { label: "À confirmer", variant: "warning" },
  confirmed: { label: "Confirmé", variant: "success" },
  cancelled: { label: "Annulé", variant: "destructive" },
  completed: { label: "Effectué", variant: "secondary" },
  no_show: { label: "Absent", variant: "outline" },
};

export const STEP_STATUS: Record<StepStatus, { label: string; variant: V }> = {
  pending: { label: "À venir", variant: "outline" },
  in_progress: { label: "En cours", variant: "default" },
  completed: { label: "Terminé", variant: "success" },
  failed: { label: "Refusé / échec", variant: "destructive" },
  skipped: { label: "Non applicable", variant: "secondary" },
};

export const DOCUMENT_STATUS: Record<DocumentStatus, { label: string; variant: V }> = {
  missing: { label: "Manquant", variant: "outline" },
  received: { label: "Reçu", variant: "default" },
  validated: { label: "Validé", variant: "success" },
  needs_correction: { label: "À corriger", variant: "warning" },
};

export function StatusBadge<K extends string>({ map, value }: { map: Record<K, { label: string; variant: V }>; value: K }) {
  const s = map[value];
  return <Badge variant={s.variant}>{s.label}</Badge>;
}

export function formatDateTime(iso: string, tz = "Africa/Conakry") {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short", timeZone: tz }).format(new Date(iso));
}

export function formatDate(iso: string, tz = "Africa/Conakry") {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: tz }).format(new Date(iso));
}
