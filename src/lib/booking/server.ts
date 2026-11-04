import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { computeSlots, type Slot } from "./slots";
import { buildIcs } from "./ics";
import { sendEmail, adminEmail } from "@/lib/email/send";
import { esc, layout, row } from "@/lib/email/templates";
import { siteConfig } from "@/config/site";
import type { Appointment } from "@/types/database";

export type BookingSettings = { timezone: string; min_notice_hours: number; max_days_ahead: number; video_provider: string };
const DEFAULT_SETTINGS: BookingSettings = { timezone: "Africa/Conakry", min_notice_hours: 24, max_days_ahead: 30, video_provider: "jitsi" };

export async function getBookingSettings(): Promise<BookingSettings> {
  const { data } = await createAdminClient().from("site_settings").select("value").eq("key", "booking").maybeSingle();
  return { ...DEFAULT_SETTINGS, ...((data?.value as Partial<BookingSettings>) ?? {}) };
}

/** Créneaux libres (lus avec la clé service : la RLS masque les RDV au public). */
export async function getAvailableSlots(now = new Date()): Promise<{ slots: Slot[]; settings: BookingSettings }> {
  const db = createAdminClient();
  const settings = await getBookingSettings();
  const horizon = new Date(now.getTime() + (settings.max_days_ahead + 1) * 86_400_000);
  const [rules, exceptions, busy] = await Promise.all([
    db.from("availability_rules").select("*").eq("is_active", true),
    db.from("availability_exceptions").select("date, start_time, end_time").gte("date", now.toISOString().slice(0, 10)),
    db
      .from("appointments")
      .select("starts_at, ends_at")
      .in("status", ["pending", "confirmed"])
      .gte("ends_at", now.toISOString())
      .lte("starts_at", horizon.toISOString()),
  ]);
  const slots = computeSlots({
    rules: (rules.data ?? []).map((r) => ({ ...r, start_time: r.start_time.slice(0, 5), end_time: r.end_time.slice(0, 5) })),
    exceptions: (exceptions.data ?? []).map((e) => ({
      date: e.date,
      start_time: e.start_time?.slice(0, 5) ?? null,
      end_time: e.end_time?.slice(0, 5) ?? null,
    })),
    busy: busy.data ?? [],
    now,
    daysAhead: settings.max_days_ahead,
    minNoticeHours: settings.min_notice_hours,
    agencyTz: settings.timezone,
  });
  return { slots, settings };
}

/** Lien de visio unique (Jitsi Meet, gratuit et sans compte). */
export function newMeetingUrl() {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  return `https://meet.jit.si/AfrigateTravel-${id}`;
}

export const manageUrl = (a: Pick<Appointment, "manage_token">) => `${siteConfig.url}/rendez-vous/gerer/${a.manage_token}`;

function when(a: Pick<Appointment, "starts_at" | "candidate_timezone">, tz = a.candidate_timezone) {
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "full", timeStyle: "short", timeZone: tz }).format(new Date(a.starts_at)) + ` (${tz})`;
}

function icsFor(a: Appointment, sequence: number, cancelled = false) {
  return buildIcs({
    uid: `${a.id}@afrigate-travel`,
    start: new Date(a.starts_at),
    end: new Date(a.ends_at),
    summary: `${a.mode === "video" ? "Visio" : "Appel"} avec AFRIGATE TRAVEL`,
    description: `Motif : ${a.reason}${a.meeting_url ? `\nLien visio : ${a.meeting_url}` : `\nNous vous appellerons au ${a.phone}`}\nGérer le rendez-vous : ${manageUrl(a)}`,
    location: a.meeting_url ?? `Téléphone : ${a.phone}`,
    url: a.meeting_url ?? undefined,
    sequence,
    cancelled,
  });
}

type Kind = "booked" | "confirmed" | "rescheduled" | "cancelled" | "reminder";
const SUBJECTS: Record<Kind, string> = {
  booked: "Votre demande de rendez-vous est enregistrée",
  confirmed: "Votre rendez-vous est confirmé",
  rescheduled: "Votre rendez-vous a été déplacé",
  cancelled: "Votre rendez-vous est annulé",
  reminder: "Rappel : votre rendez-vous demain",
};

/** E-mails de rendez-vous (candidat + agence), avec fichier .ics. */
export async function sendAppointmentEmails(a: Appointment, kind: Kind, opts: { notifyAdmin?: boolean } = {}) {
  // SEQUENCE croissante : les agendas remplacent l'ancienne version de l'événement
  const seq = Math.floor(Date.now() / 1000);
  const ics = icsFor(a, seq, kind === "cancelled");
  const access = a.meeting_url
    ? `<p style="margin:0 0 14px">Lien de la visio : <a href="${esc(a.meeting_url)}">${esc(a.meeting_url)}</a></p>`
    : `<p style="margin:0 0 14px">Un conseiller vous appellera au <strong>${esc(a.phone)}</strong>.</p>`;
  const intro: Record<Kind, string> = {
    booked: "Merci ! Votre demande de rendez-vous est bien enregistrée. Vous recevrez une confirmation de notre équipe.",
    confirmed: "Bonne nouvelle : votre rendez-vous est confirmé.",
    rescheduled: "Votre rendez-vous a été déplacé au créneau ci-dessous.",
    cancelled: "Votre rendez-vous a été annulé. Vous pouvez réserver un autre créneau à tout moment.",
    reminder: "Petit rappel : votre rendez-vous avec AFRIGATE TRAVEL a lieu dans 24 heures.",
  };

  const jobs: Promise<unknown>[] = [
    sendEmail({
      to: a.email,
      subject: `${SUBJECTS[kind]} — AFRIGATE TRAVEL`,
      html: layout({
        title: SUBJECTS[kind],
        body:
          `<p style="margin:0 0 14px">Bonjour ${esc(a.full_name.split(" ")[0])}, ${intro[kind]}</p>` +
          `<p style="margin:0 0 14px;font-size:17px"><strong>${esc(when(a))}</strong></p>` +
          (kind === "cancelled" ? "" : access) +
          row("Motif", a.reason),
        cta: kind === "cancelled" ? { label: "Réserver un autre créneau", url: `${siteConfig.url}/rendez-vous` } : { label: "Gérer mon rendez-vous", url: manageUrl(a) },
      }),
      attachments: [{ filename: "rendez-vous-afrigate.ics", content: ics, contentType: "text/calendar; charset=utf-8" }],
    }),
  ];
  const to = adminEmail();
  if (opts.notifyAdmin && to) {
    jobs.push(
      sendEmail({
        to,
        replyTo: a.email,
        subject: `RDV ${kind === "cancelled" ? "annulé" : kind === "booked" ? "demandé" : "mis à jour"} — ${a.full_name}`,
        html: layout({
          title: kind === "cancelled" ? "Rendez-vous annulé par le candidat" : "Nouvelle demande de rendez-vous",
          body:
            row("Candidat", a.full_name) +
            row("Quand", when(a, "Africa/Conakry")) +
            row("Mode", a.mode === "video" ? "Visio" : "Téléphone") +
            row("Téléphone", a.phone) +
            row("E-mail", a.email) +
            row("Motif", a.reason),
          cta: { label: "Ouvrir l'agenda", url: `${siteConfig.url}/admin/rendez-vous` },
        }),
        attachments: [{ filename: "rendez-vous.ics", content: ics, contentType: "text/calendar; charset=utf-8" }],
      }),
    );
  }
  await Promise.all(jobs);
}
