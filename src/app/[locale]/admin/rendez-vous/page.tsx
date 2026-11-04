import type { Metadata } from "next";
import { Check, Link2, Phone, Video, X } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { APPOINTMENT_STATUS, EmptyState, PageHeader, StatusBadge } from "@/components/admin/ui";
import { ActionButton, ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/form-controls";
import { Link } from "@/i18n/navigation";
import { generateMeetingLink, rescheduleAppointment, saveAppointmentNote, setAppointmentStatus } from "@/app/actions/admin-booking";
import { localDate } from "@/lib/booking/slots";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Rendez-vous" };
const TZ = "Africa/Conakry";

export default async function AppointmentsPage({ searchParams }: { searchParams: Promise<{ vue?: string }> }) {
  const { vue } = await searchParams;
  const past = vue === "passes";
  const supabase = await createClient();
  const now = new Date().toISOString();
  let q = supabase.from("appointments").select("*").limit(200);
  q = past ? q.lt("starts_at", now).order("starts_at", { ascending: false }) : q.gte("ends_at", now).order("starts_at");
  const { data: appts } = await q;
  const { data: countries } = await supabase.from("countries").select("id, name");
  const countryName = new Map((countries ?? []).map((c) => [c.id, c.name.fr]));

  const groups = new Map<string, NonNullable<typeof appts>>();
  for (const a of appts ?? []) {
    const k = localDate(new Date(a.starts_at), TZ).iso;
    groups.set(k, [...(groups.get(k) ?? []), a]);
  }
  const dayLabel = (k: string) =>
    new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeZone: "UTC" }).format(new Date(`${k}T12:00:00Z`));
  const time = (iso: string) => new Intl.DateTimeFormat("fr-FR", { timeStyle: "short", timeZone: TZ }).format(new Date(iso));

  return (
    <>
      <PageHeader
        title="Agenda des rendez-vous"
        description="Heures affichées à l'heure de Conakry."
        actions={
          <div className="flex rounded-full border p-1 text-sm">
            <Link href="/admin/rendez-vous" className={cn("rounded-full px-4 py-1.5", !past && "bg-foreground text-background")}>À venir</Link>
            <Link href="/admin/rendez-vous?vue=passes" className={cn("rounded-full px-4 py-1.5", past && "bg-foreground text-background")}>Passés</Link>
          </div>
        }
      />
      {!groups.size ? (
        <EmptyState>Aucun rendez-vous {past ? "passé" : "à venir"}.</EmptyState>
      ) : (
        <div className="grid gap-8">
          {[...groups].map(([k, list]) => (
            <section key={k}>
              <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted-foreground uppercase">{dayLabel(k)}</h2>
              <ul className="grid gap-3">
                {list.map((a) => {
                  const local = localDate(new Date(a.starts_at), TZ);
                  return (
                    <li key={a.id} className="rounded-2xl border bg-card p-4 shadow-soft">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <span className="rounded-xl bg-accent px-3 py-2 font-display text-lg font-semibold text-accent-foreground tabular-nums">{time(a.starts_at)}</span>
                          <div>
                            <p className="flex items-center gap-2 font-semibold">
                              {a.mode === "video" ? <Video className="size-4" /> : <Phone className="size-4" />} {a.full_name}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {a.phone} · {a.email}
                              {a.country_id && ` · ${countryName.get(a.country_id)}`}
                            </p>
                            <p className="mt-1 text-sm">{a.reason}</p>
                            {a.candidate_timezone !== TZ && (
                              <p className="mt-1 text-xs text-muted-foreground">
                                Fuseau du candidat : {a.candidate_timezone} (
                                {new Intl.DateTimeFormat("fr-FR", { timeStyle: "short", timeZone: a.candidate_timezone }).format(new Date(a.starts_at))})
                              </p>
                            )}
                          </div>
                        </div>
                        <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
                      </div>

                      <div className="mt-4 flex flex-wrap gap-2">
                        {a.status === "pending" && (
                          <ActionButton size="sm" run={setAppointmentStatus.bind(null, a.id, "confirmed")}>
                            <Check /> Confirmer
                          </ActionButton>
                        )}
                        {["pending", "confirmed"].includes(a.status) && (
                          <ActionButton size="sm" variant="outline" className="text-destructive" confirmText="Annuler ce rendez-vous ? Le candidat sera prévenu par e-mail." run={setAppointmentStatus.bind(null, a.id, "cancelled")}>
                            <X /> Annuler
                          </ActionButton>
                        )}
                        {past && a.status === "confirmed" && (
                          <>
                            <ActionButton size="sm" variant="secondary" run={setAppointmentStatus.bind(null, a.id, "completed")}>Effectué</ActionButton>
                            <ActionButton size="sm" variant="ghost" run={setAppointmentStatus.bind(null, a.id, "no_show")}>Absent</ActionButton>
                          </>
                        )}
                        {a.meeting_url ? (
                          <a href={a.meeting_url} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-sm hover:bg-muted">
                            <Video className="size-4" /> Ouvrir la visio
                          </a>
                        ) : (
                          <ActionButton size="sm" variant="ghost" run={generateMeetingLink.bind(null, a.id)}>
                            <Link2 /> Créer un lien visio
                          </ActionButton>
                        )}
                      </div>

                      {["pending", "confirmed"].includes(a.status) && (
                        <details className="mt-3 rounded-xl bg-muted/60 p-3 text-sm">
                          <summary className="cursor-pointer font-medium">Reporter / notes</summary>
                          <div className="mt-3 grid gap-4 md:grid-cols-2">
                            <ActionForm action={rescheduleAppointment} className="grid gap-2">
                              <input type="hidden" name="id" value={a.id} />
                              <p className="text-xs text-muted-foreground">Nouveau créneau (heure de Conakry) :</p>
                              <div className="flex gap-2">
                                <Input type="date" name="date" defaultValue={local.iso} required />
                                <Input type="time" name="time" defaultValue={local.time} step={300} required />
                              </div>
                              <SubmitButton size="sm" variant="secondary" className="justify-self-start">Reporter et prévenir</SubmitButton>
                            </ActionForm>
                            <ActionForm action={saveAppointmentNote} className="grid gap-2">
                              <input type="hidden" name="id" value={a.id} />
                              <Input name="meeting_url" placeholder="Lien visio (https://…)" defaultValue={a.meeting_url ?? ""} />
                              <Textarea name="admin_note" rows={2} placeholder="Note interne" defaultValue={a.admin_note ?? ""} className="min-h-0" />
                              <SubmitButton size="sm" variant="outline" className="justify-self-start">Enregistrer</SubmitButton>
                            </ActionForm>
                          </div>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
