"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertStaff, getCurrentProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getBookingSettings, newMeetingUrl, sendAppointmentEmails } from "@/lib/booking/server";
import { zonedToUtc } from "@/lib/booking/slots";
import type { AppointmentStatus, Database } from "@/types/database";

export type AdminState = { error?: string; success?: string } | undefined;

async function update(id: string, patch: Database["public"]["Tables"]["appointments"]["Update"]) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("appointments").update(patch).eq("id", id).select("*").single();
  if (error) throw new Error(error.code === "23P01" ? "Ce créneau chevauche un autre rendez-vous." : error.message);
  return data;
}

export async function setAppointmentStatus(id: string, status: AppointmentStatus): Promise<AdminState> {
  await assertStaff();
  try {
    const a = await update(id, { status });
    if (status === "confirmed") await sendAppointmentEmails(a, "confirmed");
    if (status === "cancelled") await sendAppointmentEmails(a, "cancelled");
    revalidatePath("/admin/rendez-vous");
    return { success: "Rendez-vous mis à jour." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

/** Report : nouvelle date/heure saisie dans le fuseau de l'agence, durée conservée. */
export async function rescheduleAppointment(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const parsed = z
    .object({ id: z.uuid(), date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), time: z.string().regex(/^\d{2}:\d{2}$/) })
    .safeParse({ id: form.get("id"), date: form.get("date"), time: form.get("time") });
  if (!parsed.success) return { error: "Date ou heure invalide" };
  const supabase = await createClient();
  const { data: current } = await supabase.from("appointments").select("starts_at, ends_at").eq("id", parsed.data.id).single();
  if (!current) return { error: "Rendez-vous introuvable" };
  const { timezone } = await getBookingSettings();
  const start = zonedToUtc(parsed.data.date, parsed.data.time, timezone);
  const duration = new Date(current.ends_at).getTime() - new Date(current.starts_at).getTime();
  try {
    const a = await update(parsed.data.id, {
      starts_at: start.toISOString(),
      ends_at: new Date(start.getTime() + duration).toISOString(),
      status: "confirmed",
      reminder_sent_at: null,
    });
    await sendAppointmentEmails(a, "rescheduled");
    revalidatePath("/admin/rendez-vous");
    return { success: "Rendez-vous reporté, le candidat a été prévenu." };
  } catch (e) {
    return { error: (e as Error).message };
  }
}

export async function saveAppointmentNote(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const id = String(form.get("id"));
  const meeting = String(form.get("meeting_url") ?? "").trim();
  if (meeting && !/^https:\/\//.test(meeting)) return { error: "Le lien de visio doit commencer par https://" };
  await update(id, { admin_note: String(form.get("admin_note") ?? "") || null, meeting_url: meeting || null });
  revalidatePath("/admin/rendez-vous");
  return { success: "Enregistré." };
}

export async function generateMeetingLink(id: string) {
  await assertStaff();
  await update(id, { meeting_url: newMeetingUrl(), mode: "video" });
  revalidatePath("/admin/rendez-vous");
}

// --- Disponibilités ---------------------------------------------------------

const ruleSchema = z
  .object({
    weekday: z.coerce.number().int().min(0).max(6),
    start_time: z.string().regex(/^\d{2}:\d{2}$/),
    end_time: z.string().regex(/^\d{2}:\d{2}$/),
    slot_minutes: z.coerce.number().int().min(10).max(240),
  })
  .refine((r) => r.end_time > r.start_time, { message: "L'heure de fin doit suivre l'heure de début" });

export async function addAvailabilityRule(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const parsed = ruleSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { timezone } = await getBookingSettings();
  const supabase = await createClient();
  const { error } = await supabase.from("availability_rules").insert({ ...parsed.data, timezone });
  if (error) return { error: error.message };
  revalidatePath("/admin/disponibilites");
  return { success: "Plage ajoutée." };
}

export async function toggleAvailabilityRule(id: string, active: boolean) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from("availability_rules").update({ is_active: active }).eq("id", id);
  revalidatePath("/admin/disponibilites");
}

export async function deleteAvailabilityRule(id: string) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from("availability_rules").delete().eq("id", id);
  revalidatePath("/admin/disponibilites");
}

export async function addException(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const parsed = z
    .object({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date invalide"),
      start_time: z.string().regex(/^\d{2}:\d{2}$/).or(z.literal("")),
      end_time: z.string().regex(/^\d{2}:\d{2}$/).or(z.literal("")),
      reason: z.string().max(200).optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { date, start_time, end_time, reason } = parsed.data;
  if ((start_time && !end_time) || (!start_time && end_time)) return { error: "Indiquez les deux heures, ou aucune pour bloquer la journée" };
  const supabase = await createClient();
  const { error } = await supabase
    .from("availability_exceptions")
    .insert({ date, start_time: start_time || null, end_time: end_time || null, reason: reason || null });
  if (error) return { error: error.message };
  revalidatePath("/admin/disponibilites");
  return { success: "Indisponibilité ajoutée." };
}

export async function deleteException(id: string) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from("availability_exceptions").delete().eq("id", id);
  revalidatePath("/admin/disponibilites");
}

export async function saveBookingSettings(_: AdminState, form: FormData): Promise<AdminState> {
  const me = await getCurrentProfile();
  if (me?.role !== "super_admin") return { error: "Réservé au super-admin" };
  const parsed = z
    .object({ min_notice_hours: z.coerce.number().int().min(0).max(240), max_days_ahead: z.coerce.number().int().min(1).max(180) })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "Valeurs invalides" };
  const current = await getBookingSettings();
  const supabase = await createClient();
  const { error } = await supabase.from("site_settings").upsert({ key: "booking", value: { ...current, ...parsed.data }, is_public: false });
  if (error) return { error: error.message };
  revalidatePath("/admin/disponibilites");
  return { success: "Réglages enregistrés." };
}
