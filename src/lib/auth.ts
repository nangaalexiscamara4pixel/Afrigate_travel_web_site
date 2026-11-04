import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import type { Profile } from "@/types/database";

/** Utilisateur connecté et son profil (null si non connecté). */
export const getCurrentProfile = cache(async (): Promise<Profile | null> => {
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return data;
});

export const isStaffRole = (p: Profile | null) => p?.role === "super_admin" || p?.role === "counselor";

/** Réservé à l'équipe (super-admin et conseillers). */
export async function requireStaff(): Promise<Profile> {
  const p = await getCurrentProfile();
  if (!p) redirect("/connexion?suite=/admin");
  if (!isStaffRole(p)) redirect("/espace-client");
  return p;
}

export async function requireSuperAdmin(): Promise<Profile> {
  const p = await requireStaff();
  if (p.role !== "super_admin") redirect("/admin");
  return p;
}

/** Réservé aux candidats sous contrat. */
export async function requireClient(): Promise<Profile> {
  const p = await getCurrentProfile();
  if (!p) redirect("/connexion?suite=/espace-client");
  if (isStaffRole(p)) redirect("/admin");
  return p;
}

/** Pour les Server Actions : lève une erreur au lieu de rediriger. */
export async function assertStaff(): Promise<Profile> {
  const p = await getCurrentProfile();
  if (!isStaffRole(p)) throw new Error("Accès refusé");
  return p!;
}
