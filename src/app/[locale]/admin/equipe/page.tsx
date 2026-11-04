import type { Metadata } from "next";
import { requireSuperAdmin } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ActionButton, ActionForm } from "@/components/admin/action-form";
import { SubmitButton } from "@/components/forms/submit-button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/form-controls";
import { Badge } from "@/components/ui/badge";
import { inviteStaff, resendInvite, setStaffRole } from "@/app/actions/admin-dossiers";

export const metadata: Metadata = { title: "Équipe" };

export default async function TeamPage() {
  const me = await requireSuperAdmin();
  const supabase = await createClient();
  const { data: staff } = await supabase.from("profiles").select("*").in("role", ["super_admin", "counselor"]).order("created_at");
  return (
    <>
      <PageHeader title="Équipe" description="Super-admin : accès complet. Conseiller : tout sauf l'équipe et les réglages." />
      <Panel>
        <ul className="grid gap-2">
          {staff?.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm">
              <span className="min-w-0 flex-1">
                <span className="font-medium">{s.full_name || "—"}</span>
                <span className="block text-muted-foreground">{s.email}</span>
              </span>
              <Badge variant={s.role === "super_admin" ? "default" : "secondary"}>{s.role === "super_admin" ? "Super-admin" : "Conseiller·ère"}</Badge>
              {s.id !== me.id && (
                <>
                  <ActionButton size="sm" variant="outline" run={setStaffRole.bind(null, s.id, s.role === "super_admin" ? "counselor" : "super_admin")}>
                    {s.role === "super_admin" ? "Passer conseiller" : "Passer super-admin"}
                  </ActionButton>
                  <ActionButton size="sm" variant="ghost" run={resendInvite.bind(null, s.id)}>Renvoyer l&apos;accès</ActionButton>
                  <ActionButton size="sm" variant="ghost" className="text-destructive" confirmText="Retirer l'accès administrateur ? (le compte devient un compte candidat sans dossier)" run={setStaffRole.bind(null, s.id, "client")}>
                    Retirer
                  </ActionButton>
                </>
              )}
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="Inviter un collaborateur" className="mt-6">
        <ActionForm action={inviteStaff} className="grid gap-3 sm:grid-cols-[1fr_1fr_12rem_auto] sm:items-end">
          <label className="grid gap-1 text-sm">Nom<Input name="full_name" required /></label>
          <label className="grid gap-1 text-sm">E-mail<Input name="email" type="email" required /></label>
          <label className="grid gap-1 text-sm">
            Rôle
            <Select name="role" defaultValue="counselor">
              <option value="counselor">Conseiller·ère</option>
              <option value="super_admin">Super-admin</option>
            </Select>
          </label>
          <SubmitButton>Inviter</SubmitButton>
        </ActionForm>
      </Panel>
    </>
  );
}
