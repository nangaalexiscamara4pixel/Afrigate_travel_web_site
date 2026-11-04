import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendAppointmentEmails } from "@/lib/booking/server";

/**
 * Rappels la veille des rendez-vous confirmés (ou en attente).
 * Appelé chaque matin à 8 h par le cron Vercel (vercel.json), qui envoie automatiquement
 * l'en-tête « Authorization: Bearer <CRON_SECRET> ».
 */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }
  const db = createAdminClient();
  const now = Date.now();
  // Un passage par jour : la fenêtre de 24 h (de +12 h à +36 h) couvre tous les rendez-vous du
  // lendemain sans trou d'un jour à l'autre ; reminder_sent_at évite les doublons.
  const { data } = await db
    .from("appointments")
    .select("*")
    .in("status", ["pending", "confirmed"])
    .is("reminder_sent_at", null)
    .gte("starts_at", new Date(now + 12 * 3_600_000).toISOString())
    .lt("starts_at", new Date(now + 36 * 3_600_000).toISOString());

  let sent = 0;
  for (const a of data ?? []) {
    await sendAppointmentEmails(a, "reminder");
    await db.from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", a.id);
    sent++;
  }
  return NextResponse.json({ ok: true, sent });
}

export const POST = GET;
