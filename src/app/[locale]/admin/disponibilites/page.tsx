import type { Metadata } from "next";
import { Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/auth";
import { getBookingSettings } from "@/lib/booking/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ActionButton, ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/form-controls";
import {
  addAvailabilityRule,
  addException,
  deleteAvailabilityRule,
  deleteException,
  saveBookingSettings,
  toggleAvailabilityRule,
} from "@/app/actions/admin-booking";

export const metadata: Metadata = { title: "Disponibilités" };
const DAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];

export default async function AvailabilityPage() {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const [{ data: rules }, { data: exceptions }, settings, me] = await Promise.all([
    supabase.from("availability_rules").select("*").order("weekday").order("start_time"),
    supabase.from("availability_exceptions").select("*").gte("date", today).order("date"),
    getBookingSettings(),
    getCurrentProfile(),
  ]);

  return (
    <>
      <PageHeader title="Disponibilités" description={`Plages horaires proposées aux candidats (fuseau de l'agence : ${settings.timezone}).`} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Plages hebdomadaires">
          <ul className="mb-5 grid gap-2">
            {rules?.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm">
                <span className="w-24 font-medium">{DAYS[r.weekday]}</span>
                <span className="tabular-nums">
                  {r.start_time.slice(0, 5)} – {r.end_time.slice(0, 5)}
                </span>
                <span className="text-muted-foreground">créneaux de {r.slot_minutes} min</span>
                <span className="ml-auto flex gap-1">
                  <ActionButton size="sm" variant={r.is_active ? "secondary" : "outline"} run={toggleAvailabilityRule.bind(null, r.id, !r.is_active)}>
                    {r.is_active ? "Active" : "Inactive"}
                  </ActionButton>
                  <ActionButton size="icon" variant="ghost" aria-label="Supprimer" confirmText="Supprimer cette plage ?" run={deleteAvailabilityRule.bind(null, r.id)}>
                    <Trash2 />
                  </ActionButton>
                </span>
              </li>
            ))}
            {!rules?.length && <li className="text-sm text-muted-foreground">Aucune plage : les candidats ne peuvent pas réserver.</li>}
          </ul>
          <ActionForm action={addAvailabilityRule} className="grid gap-2 rounded-xl bg-muted/60 p-3">
            <p className="text-sm font-medium">Ajouter une plage</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <Select name="weekday" aria-label="Jour" defaultValue="1">
                {DAYS.map((d, i) => (
                  <option key={d} value={i}>
                    {d}
                  </option>
                ))}
              </Select>
              <Input name="start_time" type="time" defaultValue="09:00" aria-label="Début" required />
              <Input name="end_time" type="time" defaultValue="17:00" aria-label="Fin" required />
              <Select name="slot_minutes" aria-label="Durée" defaultValue="30">
                {[15, 20, 30, 45, 60, 90].map((m) => (
                  <option key={m} value={m}>
                    {m} min
                  </option>
                ))}
              </Select>
            </div>
            <SubmitButton size="sm" className="justify-self-start">Ajouter</SubmitButton>
          </ActionForm>
        </Panel>

        <div className="grid content-start gap-5">
          <Panel title="Jours et plages bloqués">
            <ul className="mb-5 grid gap-2">
              {exceptions?.map((e) => (
                <li key={e.id} className="flex items-center gap-3 rounded-xl border p-3 text-sm">
                  <span className="font-medium">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${e.date}T12:00:00Z`))}</span>
                  <span className="text-muted-foreground">
                    {e.start_time ? `${e.start_time.slice(0, 5)} – ${e.end_time?.slice(0, 5)}` : "Journée entière"}
                    {e.reason && ` · ${e.reason}`}
                  </span>
                  <ActionButton size="icon" variant="ghost" className="ml-auto" aria-label="Supprimer" run={deleteException.bind(null, e.id)}>
                    <Trash2 />
                  </ActionButton>
                </li>
              ))}
              {!exceptions?.length && <li className="text-sm text-muted-foreground">Aucun blocage à venir.</li>}
            </ul>
            <ActionForm action={addException} className="grid gap-2 rounded-xl bg-muted/60 p-3">
              <p className="text-sm font-medium">Bloquer un jour (ou une plage)</p>
              <div className="grid grid-cols-3 gap-2">
                <Input name="date" type="date" min={today} required aria-label="Date" />
                <Input name="start_time" type="time" aria-label="De (facultatif)" />
                <Input name="end_time" type="time" aria-label="À (facultatif)" />
              </div>
              <Input name="reason" placeholder="Motif (facultatif)" />
              <SubmitButton size="sm" className="justify-self-start">Bloquer</SubmitButton>
            </ActionForm>
          </Panel>

          {me?.role === "super_admin" && (
            <Panel title="Règles de réservation">
              <ActionForm action={saveBookingSettings} className="grid gap-3 text-sm">
                <label className="grid gap-1">
                  Délai minimum avant un rendez-vous (heures)
                  <Input name="min_notice_hours" type="number" min={0} max={240} defaultValue={settings.min_notice_hours} />
                </label>
                <label className="grid gap-1">
                  Réservation possible jusqu&apos;à (jours)
                  <Input name="max_days_ahead" type="number" min={1} max={180} defaultValue={settings.max_days_ahead} />
                </label>
                <SubmitButton size="sm" variant="secondary" className="justify-self-start">Enregistrer</SubmitButton>
              </ActionForm>
            </Panel>
          )}
        </div>
      </div>
    </>
  );
}
