"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Check, CircleDashed, Loader, MinusCircle, X } from "lucide-react";
import type { DossierStep } from "@/types/database";
import { cn } from "@/lib/utils";

const ICON = { pending: CircleDashed, in_progress: Loader, completed: Check, failed: X, skipped: MinusCircle };

function stepLabel(s: DossierStep) {
  const base = s.label.fr;
  if (!s.is_decision) return base;
  if (s.status === "completed") return `${base} — obtenue ✓`;
  if (s.status === "failed") return `${base} — refusée`;
  return base;
}

export function ProgressBar({ value }: { value: number }) {
  return (
    <div className="grid gap-2">
      <div className="flex items-baseline justify-between text-sm">
        <span className="font-medium">Progression du dossier</span>
        <span className="font-display text-2xl font-semibold text-highlight tabular-nums">{value} %</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <motion.div
          className="h-full rounded-full bg-gradient-to-r from-amber to-orange"
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
    </div>
  );
}

/** Timeline animée du suivi de dossier (étapes propres au pays). */
export function DossierTimeline({ steps }: { steps: DossierStep[] }) {
  const reduce = useReducedMotion();
  return (
    <ol className="relative grid gap-1">
      {steps.map((s, i) => {
        const Icon = ICON[s.status];
        const last = i === steps.length - 1;
        return (
          <motion.li
            key={s.id}
            initial={reduce ? false : { opacity: 0, x: -14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.08, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="relative flex gap-4 pb-5"
          >
            {!last && (
              <span
                aria-hidden
                className={cn("absolute top-10 bottom-0 left-[19px] w-0.5", s.status === "completed" ? "bg-gradient-to-b from-orange to-amber" : "bg-border")}
              />
            )}
            <span
              className={cn(
                "relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full border-2",
                s.status === "completed" && "border-success bg-success text-white",
                s.status === "in_progress" && "border-orange bg-accent text-accent-foreground",
                s.status === "failed" && "border-destructive bg-destructive text-white",
                s.status === "pending" && "border-border bg-card text-muted-foreground",
                s.status === "skipped" && "border-border bg-muted text-muted-foreground",
              )}
            >
              <Icon className={cn("size-5", s.status === "in_progress" && !reduce && "animate-[spin_3s_linear_infinite]")} />
              {s.status === "in_progress" && !reduce && <span className="absolute inset-0 animate-ping rounded-full border-2 border-orange/50" />}
            </span>
            <div className="pt-1.5">
              <p className={cn("font-medium", s.status === "pending" && "text-muted-foreground", s.status === "skipped" && "line-through opacity-60")}>
                {stepLabel(s)}
              </p>
              {s.client_note && <p className="mt-1 text-sm text-muted-foreground">{s.client_note}</p>}
              {s.completed_at && (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium" }).format(new Date(s.completed_at))}
                </p>
              )}
            </div>
          </motion.li>
        );
      })}
    </ol>
  );
}
