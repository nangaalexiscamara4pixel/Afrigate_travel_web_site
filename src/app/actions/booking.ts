"use server";

import { bookingSchema, toE164, type BookingInput } from "@/lib/validation";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkRateLimit, clientFingerprint } from "@/lib/anti-spam";
import { getAvailableSlots, newMeetingUrl, sendAppointmentEmails } from "@/lib/booking/server";

export type BookingResult =
  | { ok: true; manageToken: string; meetingUrl: string | null }
  | { ok: false; error: string; slotTaken?: boolean; fieldErrors?: Record<string, string> };

export async function bookAppointment(input: BookingInput): Promise<BookingResult> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const i of parsed.error.issues) fieldErrors[String(i.path[0])] ??= i.message;
    return { ok: false, error: "Certains champs sont à corriger.", fieldErrors };
  }
  const v = parsed.data;
  if (v.website) return { ok: false, error: "Requête refusée." };
  if (!isSupabaseConfigured || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return { ok: false, error: "La prise de rendez-vous n'est pas encore reliée à la base de données." };
  }

  const { ipHash } = await clientFingerprint();
  if (!(await checkRateLimit(`booking:${ipHash}`, [{ max: 3, windowMinutes: 60 }]))) {
    return { ok: false, error: "Trop de réservations depuis cet appareil. Contactez-nous sur WhatsApp." };
  }

  // Le créneau doit faire partie des disponibilités réelles (pas d'horaire arbitraire)
  const { slots } = await getAvailableSlots();
  const slot = slots.find((s) => new Date(s.start).getTime() === new Date(v.startsAt).getTime());
  if (!slot) return { ok: false, slotTaken: true, error: "Ce créneau n'est plus disponible. Choisissez-en un autre." };

  const db = createAdminClient();
  const { data: country } = v.country ? await db.from("countries").select("id").eq("slug", v.country).maybeSingle() : { data: null };
  const { data: appt, error } = await db
    .from("appointments")
    .insert({
      full_name: v.fullName,
      email: v.email,
      phone: toE164(v.dialCode, v.phone),
      country_id: country?.id ?? null,
      reason: v.reason,
      mode: v.mode,
      starts_at: slot.start,
      ends_at: slot.end,
      candidate_timezone: v.timezone,
      meeting_url: v.mode === "video" ? newMeetingUrl() : null,
      consent_at: new Date().toISOString(),
    })
    .select("*")
    .single();

  if (error || !appt) {
    // 23P01 = violation de la contrainte d'exclusion : quelqu'un vient de prendre ce créneau
    if (error?.code === "23P01") return { ok: false, slotTaken: true, error: "Ce créneau vient d'être réservé. Choisissez-en un autre." };
    console.error("Réservation :", error?.message);
    return { ok: false, error: "Une erreur est survenue. Réessayez." };
  }

  await sendAppointmentEmails(appt, "booked", { notifyAdmin: true });
  return { ok: true, manageToken: appt.manage_token, meetingUrl: appt.meeting_url };
}

/** Annulation par le candidat via le lien reçu par e-mail. */
export async function cancelByToken(token: string): Promise<{ ok: boolean; error?: string }> {
  if (!/^[0-9a-f-]{36}$/.test(token)) return { ok: false, error: "Lien invalide" };
  const db = createAdminClient();
  const { data: appt } = await db.from("appointments").select("*").eq("manage_token", token).maybeSingle();
  if (!appt) return { ok: false, error: "Rendez-vous introuvable" };
  if (!["pending", "confirmed"].includes(appt.status)) return { ok: false, error: "Ce rendez-vous ne peut plus être annulé." };
  const { data: updated } = await db.from("appointments").update({ status: "cancelled" }).eq("id", appt.id).select("*").single();
  if (updated) await sendAppointmentEmails(updated, "cancelled", { notifyAdmin: true });
  return { ok: true };
}
