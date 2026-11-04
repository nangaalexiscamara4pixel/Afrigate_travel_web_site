import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendAppointmentEmails } from "@/lib/booking/server";

/**
 * Rappels 24 h avant les rendez-vous confirmés (ou en attente).
 * Appelé toutes les heures par Supabase pg_cron (voir supabase/cron.sql) ou par un cron Vercel.
 * Protégé par l'en-tête « Authorization: Bearer <CRON_SECRET> ».
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const db = createAdminClient();
  const now = Date.now();
  // fenêtre large (22 h – 26 h) pour tolérer un passage manqué ; reminder_sent_at évite les doublons
  const { data } = await db
    .from("appointments")
    .select("*")
    .in("status", ["pending", "confirmed"])
    .is("reminder_sent_at", null)
    .gte("starts_at", new Date(now + 22 * 3_600_000).toISOString())
    .lte("starts_at", new Date(now + 26 * 3_600_000).toISOString());

  let sent = 0;
  for (const a of data ?? []) {
    await sendAppointmentEmails(a, "reminder");
    await db.from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", a.id);
    sent++;
  }
  return NextResponse.json({ ok: true, sent });
}

export const POST = GET;
