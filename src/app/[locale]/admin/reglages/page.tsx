import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/form-controls";
import { saveContactSettings } from "@/app/actions/admin-content";

export const metadata: Metadata = { title: "Réglages" };

export default async function SettingsPage() {
  await requireSuperAdmin();
  const supabase = await createClient();
  const { data } = await supabase.from("site_settings").select("*").in("key", ["contact", "social"]);
  const get = (key: string) => (data?.find((s) => s.key === key)?.value ?? {}) as Record<string, string>;
  const contact = get("contact");
  const social = get("social");
  const checks = [
    ["Envoi d'e-mails (Resend)", Boolean(process.env.RESEND_API_KEY)],
    ["E-mail de notification admin", Boolean(process.env.ADMIN_NOTIFICATION_EMAIL)],
    ["Rappels de RDV (CRON_SECRET)", Boolean(process.env.CRON_SECRET)],
    ["Anti-robot Turnstile", Boolean(process.env.TURNSTILE_SECRET_KEY)],
    ["API WhatsApp Business", Boolean(process.env.WHATSAPP_CLOUD_API_TOKEN)],
  ] as const;

  return (
    <>
      <PageHeader title="Réglages" description="Coordonnées de l'agence et état des services connectés." />
      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Panel title="Coordonnées et réseaux">
          <ActionForm action={saveContactSettings} className="grid gap-3 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="grid gap-1">Téléphone principal affiché<Input name="phone" defaultValue={contact.phone} /></label>
              <label className="grid gap-1">WhatsApp principal (format international)<Input name="whatsapp" defaultValue={contact.whatsapp} placeholder="40757256574" /></label>
              <label className="grid gap-1">Second téléphone affiché<Input name="phone2" defaultValue={contact.phone2} /></label>
              <label className="grid gap-1">Second WhatsApp<Input name="whatsapp2" defaultValue={contact.whatsapp2} placeholder="224610324403" /></label>
              <label className="grid gap-1">E-mail public<Input name="email" type="email" defaultValue={contact.email?.startsWith("[") ? "" : contact.email} /></label>
              <label className="grid gap-1">Horaires<Input name="hours" defaultValue={contact.hours} /></label>
            </div>
            <label className="grid gap-1">Adresse<Input name="address" defaultValue={contact.address?.startsWith("[") ? "" : contact.address} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              {["facebook", "instagram", "tiktok", "linkedin"].map((k) => (
                <label key={k} className="grid gap-1 capitalize">{k}<Input name={k} defaultValue={social[k]} placeholder="https://…" /></label>
              ))}
            </div>
            <SubmitButton size="sm" className="justify-self-start">Enregistrer</SubmitButton>
          </ActionForm>
        </Panel>
        <Panel title="Services">
          <ul className="grid gap-2 text-sm">
            {checks.map(([label, ok]) => (
              <li key={label} className="flex items-center justify-between gap-3 rounded-xl border p-3">
                {label}
                <span className={ok ? "text-success" : "text-muted-foreground"}>{ok ? "Configuré" : "Non configuré"}</span>
              </li>
            ))}
          </ul>
          <Alert className="mt-4">Les clés se renseignent dans les variables d&apos;environnement (Vercel), jamais dans l&apos;interface.</Alert>
        </Panel>
      </div>
    </>
  );
}
