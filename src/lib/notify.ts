import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/send";
import { esc, layout } from "@/lib/email/templates";
import { siteConfig } from "@/config/site";

/**
 * Prévient un candidat : notification dans son espace + e-mail.
 * Utilise la clé service (l'appelant a déjà vérifié qu'il fait partie de l'équipe).
 */
export async function notifyClient(
  dossierId: string,
  n: { type: string; title: string; body?: string; emailIntro?: string },
) {
  const db = createAdminClient();
  const { data: dossier } = await db.from("dossiers").select("client_id").eq("id", dossierId).single();
  if (!dossier) return;
  const { data: client } = await db.from("profiles").select("id, email, full_name").eq("id", dossier.client_id).single();
  if (!client) return;

  await db.from("notifications").insert({
    user_id: client.id,
    type: n.type,
    title: n.title,
    body: n.body ?? null,
    link: "/espace-client",
  });
  if (client.email)
    await sendEmail({
      to: client.email,
      subject: `${n.title} — AFRIGATE TRAVEL`,
      html: layout({
        title: n.title,
        body:
          `<p style="margin:0 0 14px">Bonjour ${esc(client.full_name?.split(" ")[0] ?? "")},</p>` +
          `<p style="margin:0 0 14px">${esc(n.emailIntro ?? n.body ?? "Votre dossier a été mis à jour.")}</p>`,
        cta: { label: "Ouvrir mon espace", url: `${siteConfig.url}/espace-client` },
      }),
    });
}
