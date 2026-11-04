import { CalendarClock, CheckCircle2, CircleDollarSign, FileCheck2, GraduationCap, Info, Sparkles, Stamp, Clock } from "lucide-react";
import { Reveal } from "@/components/motion/reveal";
import { Badge } from "@/components/ui/badge";
import type { CountryBlock } from "@/lib/content/country";
import type { SectionKind } from "@/types/database";

const ICONS: Record<SectionKind, typeof Info> = {
  why: Sparkles,
  admission: GraduationCap,
  visa: Stamp,
  documents: FileCheck2,
  timeline: CalendarClock,
  costs: CircleDollarSign,
  life: Sparkles,
  custom: Info,
};

const PROCEDURE_LABEL = { admission: "Admission", visa: "Visa", other: "Autre" } as const;

function Steps({ steps, start = 1 }: { steps: NonNullable<CountryBlock["steps"]>; start?: number }) {
  if (!steps.length) return null;
  return (
    <ol className="relative mt-8 grid gap-4 before:absolute before:top-4 before:bottom-4 before:left-[19px] before:w-0.5 before:bg-[color-mix(in_oklab,var(--country-accent),transparent_60%)]">
      {steps.map((s, i) => (
        <Reveal as="li" key={s.id} delay={i * 0.06} className="relative pl-14">
          <span className="absolute top-3 left-0 flex size-10 items-center justify-center rounded-full bg-country font-display font-semibold text-country-fg shadow-soft ring-4 ring-background">
            {start + i}
          </span>
          <div className="rounded-2xl border bg-card p-5 shadow-soft">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h4 className="text-lg font-semibold">{s.title}</h4>
              {s.duration && (
                <Badge variant="secondary">
                  <Clock /> {s.duration}
                </Badge>
              )}
            </div>
            {s.description && <div className="prose-content mt-2 text-muted-foreground" dangerouslySetInnerHTML={{ __html: s.description }} />}
          </div>
        </Reveal>
      ))}
    </ol>
  );
}

function Documents({ documents }: { documents: NonNullable<CountryBlock["documents"]> }) {
  if (!documents.length) return null;
  return (
    <ul className="mt-8 grid gap-3 sm:grid-cols-2">
      {documents.map((d, i) => (
        <Reveal as="li" key={d.id} delay={(i % 2) * 0.06}>
          <div className="flex h-full gap-3 rounded-2xl border bg-card p-4 shadow-soft">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-country-ink" />
            <div>
              <p className="font-medium">{d.name}</p>
              {d.description && <p className="mt-1 text-sm text-muted-foreground">{d.description}</p>}
              <div className="mt-2 flex gap-1.5">
                <Badge variant="outline">{PROCEDURE_LABEL[d.procedure]}</Badge>
                {!d.mandatory && <Badge variant="secondary">Facultatif</Badge>}
              </div>
            </div>
          </div>
        </Reveal>
      ))}
    </ul>
  );
}

/** Un bloc de la page pays — la structure varie librement d'un pays à l'autre. */
export function CountryBlockView({ block, anchor }: { block: CountryBlock; anchor: string }) {
  const Icon = ICONS[block.kind] ?? Info;
  return (
    <section id={anchor} aria-labelledby={`${anchor}-titre`} className="scroll-mt-40">
      <Reveal>
        <div className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-[color-mix(in_oklab,var(--country-accent),transparent_85%)] text-country-ink">
            <Icon className="size-5" />
          </span>
          <h2 id={`${anchor}-titre`} className="text-2xl font-semibold sm:text-3xl">
            {block.title}
          </h2>
        </div>
        {block.body && <div className="prose-content mt-5 max-w-3xl text-lg text-muted-foreground" dangerouslySetInnerHTML={{ __html: block.body }} />}
      </Reveal>
      {block.steps && <Steps steps={block.steps} start={block.stepStart} />}
      {block.documents && <Documents documents={block.documents} />}
    </section>
  );
}
