import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { CalendarDays, Phone, Video } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { APPOINTMENT_STATUS, StatusBadge } from "@/components/admin/ui";
import { CancelAppointmentButton } from "@/components/forms/cancel-appointment";

export const metadata: Metadata = { title: "Mon rendez-vous", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function ManageAppointment({ params }: { params: Promise<{ locale: string; token: string }> }) {
  const { locale, token } = await params;
  setRequestLocale(locale);
  if (!isSupabaseConfigured || !/^[0-9a-f-]{36}$/.test(token)) notFound();
  const { data: a } = await createAdminClient()
    .from("appointments")
    .select("starts_at, candidate_timezone, mode, meeting_url, status, reason")
    .eq("manage_token", token)
    .maybeSingle();
  if (!a) notFound();
  const when = new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: a.candidate_timezone }).format(new Date(a.starts_at));

  return (
    <main className="container-page max-w-2xl pt-36 pb-20">
      <h1 className="text-3xl font-semibold sm:text-4xl">Mon rendez-vous</h1>
      <div className="mt-6 grid gap-4 rounded-3xl border bg-card p-6 shadow-soft">
        <StatusBadge map={APPOINTMENT_STATUS} value={a.status} />
        <p className="flex items-center gap-3 text-lg font-medium capitalize">
          <CalendarDays className="size-5 text-highlight" /> {when} <span className="text-sm text-muted-foreground normal-case">({a.candidate_timezone})</span>
        </p>
        <p className="flex items-center gap-3">
          {a.mode === "video" ? <Video className="size-5 text-highlight" /> : <Phone className="size-5 text-highlight" />}
          {a.mode === "video" ? (
            a.meeting_url ? (
              <a href={a.meeting_url} className="text-highlight underline" target="_blank" rel="noopener noreferrer">
                Rejoindre la visio
              </a>
            ) : (
              "Visio"
            )
          ) : (
            "Un conseiller vous appellera."
          )}
        </p>
        <p className="text-sm text-muted-foreground">Motif : {a.reason}</p>
        {["pending", "confirmed"].includes(a.status) && <CancelAppointmentButton token={token} />}
      </div>
    </main>
  );
}
