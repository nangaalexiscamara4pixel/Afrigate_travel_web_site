import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";

/** Empreinte de l'adresse IP (jamais stockée en clair — RGPD). */
export async function clientFingerprint() {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "inconnue";
  const salt = process.env.SUPABASE_SERVICE_ROLE_KEY?.slice(-16) ?? "afrigate";
  return {
    ipHash: createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 32),
    userAgent: h.get("user-agent")?.slice(0, 300) ?? null,
  };
}

/**
 * Limitation de fréquence : `max` envois par fenêtre de `windowMinutes` pour un même bucket.
 * Renvoie false si la limite est atteinte (sinon enregistre l'envoi).
 */
export async function checkRateLimit(bucket: string, rules: { max: number; windowMinutes: number }[]) {
  const db = createAdminClient();
  for (const r of rules) {
    const since = new Date(Date.now() - r.windowMinutes * 60_000).toISOString();
    const { count } = await db
      .from("rate_limit_hits")
      .select("id", { count: "exact", head: true })
      .eq("bucket", bucket)
      .gte("created_at", since);
    if ((count ?? 0) >= r.max) return false;
  }
  await db.from("rate_limit_hits").insert({ bucket });
  return true;
}

/** Vérification Cloudflare Turnstile (optionnelle : ignorée si la clé secrète est absente). */
export async function verifyTurnstile(token: string | undefined) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return true;
  if (!token) return false;
  const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
    method: "POST",
    body: new URLSearchParams({ secret, response: token }),
  });
  const json = (await res.json().catch(() => ({}))) as { success?: boolean };
  return json.success === true;
}
