"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { assertStaff } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cleanHtml } from "@/lib/sanitize";
import { ENTITIES, type EntityKey } from "@/config/admin-entities";
import { safeName } from "@/lib/files";

export type AdminState = { error?: string; success?: string } | undefined;
type Json = Record<string, unknown>;

/** Le site public est régénéré après chaque modification de contenu. */
function refreshPublic(slug?: string) {
  revalidatePath("/", "layout");
  if (slug) revalidatePath(`/pays/${slug}`);
}

const loc = (prev: unknown, fr: string) => ({ ...((prev as Json) ?? {}), fr });
const hex = z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Couleur invalide (format #RRGGBB)");

// --- Pays -------------------------------------------------------------------

const countrySchema = z.object({
  id: z.uuid().optional().or(z.literal("")),
  slug: z.string().regex(/^[a-z0-9-]+$/, "Identifiant d'URL : lettres minuscules, chiffres et tirets"),
  iso_code: z.string().regex(/^[A-Za-z]{2}$/, "Code ISO à 2 lettres (ex. FR)"),
  name: z.string().trim().min(2, "Nom requis"),
  tagline: z.string().trim().max(200).optional(),
  intro: z.string().optional(),
  accent_color: hex,
  accent_color_alt: hex.or(z.literal("")),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  hero_image_url: z.string().url().or(z.literal("")).optional(),
  card_image_url: z.string().url().or(z.literal("")).optional(),
  seo_title: z.string().max(70).optional(),
  seo_description: z.string().max(170).optional(),
  is_active: z.string().optional(),
});

export async function saveCountry(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const parsed = countrySchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const v = parsed.data;
  const supabase = await createClient();
  const prev = v.id ? (await supabase.from("countries").select("*").eq("id", v.id).single()).data : null;

  const row = {
    slug: v.slug,
    iso_code: v.iso_code.toUpperCase(),
    name: loc(prev?.name, v.name),
    tagline: loc(prev?.tagline, v.tagline ?? ""),
    intro: loc(prev?.intro, cleanHtml(v.intro)),
    accent_color: v.accent_color,
    accent_color_alt: v.accent_color_alt || null,
    latitude: v.latitude ?? null,
    longitude: v.longitude ?? null,
    hero_image_url: v.hero_image_url || null,
    card_image_url: v.card_image_url || null,
    seo_title: loc(prev?.seo_title, v.seo_title ?? ""),
    seo_description: loc(prev?.seo_description, v.seo_description ?? ""),
    is_active: v.is_active === "on",
  };
  const { error } = prev
    ? await supabase.from("countries").update(row).eq("id", prev.id)
    : await supabase.from("countries").insert({ ...row, sort_order: 99 });
  if (error) return { error: error.code === "23505" ? "Cet identifiant d'URL existe déjà." : error.message };
  refreshPublic(v.slug);
  if (prev && prev.slug !== v.slug) refreshPublic(prev.slug);
  revalidatePath("/admin/pays");
  return { success: prev ? "Pays enregistré." : "Pays créé : ajoutez maintenant ses sections et étapes." };
}

export async function toggleCountry(id: string, active: boolean) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from("countries").update({ is_active: active }).eq("id", id);
  refreshPublic();
  revalidatePath("/admin/pays");
}

export async function moveCountry(id: string, dir: -1 | 1) {
  await assertStaff();
  const supabase = await createClient();
  const { data: list } = await supabase.from("countries").select("id, sort_order").order("sort_order").order("created_at");
  await swap(supabase, "countries", list ?? [], id, dir);
  refreshPublic();
  revalidatePath("/admin/pays");
}

/** Image dans le bucket public « public-media » : renvoie l'URL publique. */
export async function uploadPublicImage(form: FormData): Promise<{ url?: string; error?: string }> {
  await assertStaff();
  const file = form.get("file");
  if (!(file instanceof File)) return { error: "Aucun fichier" };
  if (!["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type)) return { error: "Image JPG, PNG, WebP ou AVIF uniquement" };
  if (file.size > 5 * 1024 * 1024) return { error: "Image trop lourde (5 Mo max)" };
  const folder = String(form.get("folder") ?? "divers").replace(/[^a-z0-9-]/g, "");
  const path = `${folder}/${Date.now()}-${safeName(file.name)}`;
  const supabase = await createClient();
  const { error } = await supabase.storage.from("public-media").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
  if (error) return { error: error.message };
  return { url: supabase.storage.from("public-media").getPublicUrl(path).data.publicUrl };
}

// --- Éléments d'un pays (générique) ---------------------------------------------

type Sortable = { id: string; sort_order: number };

async function swap(supabase: Awaited<ReturnType<typeof createClient>>, table: string, list: Sortable[], id: string, dir: -1 | 1) {
  // renumérote proprement puis échange avec le voisin
  const ordered = list.map((x, i) => ({ ...x, sort_order: i + 1 }));
  const i = ordered.findIndex((x) => x.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ordered.length) return;
  [ordered[i].sort_order, ordered[j].sort_order] = [ordered[j].sort_order, ordered[i].sort_order];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const t = supabase.from(table as any);
  await Promise.all(ordered.map((x) => t.update({ sort_order: x.sort_order } as never).eq("id", x.id)));
}

export async function saveCountryItem(kind: EntityKey, countryId: string, _: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const def = ENTITIES[kind];
  const supabase = await createClient();
  const id = String(form.get("id") ?? "");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const table = supabase.from(def.table as any);
  const prev = id ? ((await table.select("*").eq("id", id).single()).data as Json | null) : null;

  const row: Json = {};
  for (const f of def.fields) {
    const raw = form.get(f.name);
    if (f.type === "checkbox") row[f.name] = raw === "on";
    else if (f.type === "select") row[f.name] = String(raw ?? f.options[0].value);
    else {
      let value = String(raw ?? "").trim();
      if (f.type === "rich") value = cleanHtml(value);
      if (f.type === "text" && f.required && !value) return { error: `« ${f.label} » est requis` };
      row[f.name] = "localized" in f && f.localized ? loc(prev?.[f.name], value) : value;
    }
  }

  let error;
  if (prev) ({ error } = await supabase.from(def.table as never).update(row as never).eq("id", id));
  else {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { count } = await supabase.from(def.table as any).select("id", { count: "exact", head: true }).eq("country_id", countryId);
    ({ error } = await supabase.from(def.table as never).insert({ ...row, country_id: countryId, sort_order: (count ?? 0) + 1 } as never));
  }
  if (error) return { error: error.message };
  const { data: c } = await supabase.from("countries").select("slug").eq("id", countryId).single();
  refreshPublic(c?.slug);
  revalidatePath(`/admin/pays/${countryId}`);
  return { success: "Enregistré." };
}

export async function deleteCountryItem(kind: EntityKey, id: string, countryId: string) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from(ENTITIES[kind].table as never).delete().eq("id", id);
  const { data: c } = await supabase.from("countries").select("slug").eq("id", countryId).single();
  refreshPublic(c?.slug);
  revalidatePath(`/admin/pays/${countryId}`);
}

export async function moveCountryItem(kind: EntityKey, id: string, countryId: string, dir: -1 | 1) {
  await assertStaff();
  const def = ENTITIES[kind];
  const supabase = await createClient();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const t = supabase.from(def.table as any);
  const { data: me } = (await t.select("*").eq("id", id).single()) as { data: Json | null };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let q = supabase.from(def.table as any).select("id, sort_order").eq("country_id", countryId);
  if (def.scope && me) q = q.eq(def.scope, me[def.scope] as string);
  const { data: list } = await q.order("sort_order");
  await swap(supabase, def.table, (list ?? []) as unknown as Sortable[], id, dir);
  const { data: c } = await supabase.from("countries").select("slug").eq("id", countryId).single();
  refreshPublic(c?.slug);
  revalidatePath(`/admin/pays/${countryId}`);
}

// --- Contenus généraux : témoignages, FAQ, chiffres, réglages ------------------------

export async function saveTestimonial(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const v = z
    .object({
      id: z.string().optional(),
      author_name: z.string().trim().min(2, "Nom requis"),
      author_detail: z.string().max(200).optional(),
      quote: z.string().trim().min(10, "Témoignage trop court"),
      country_id: z.string().optional(),
      photo_url: z.string().url().or(z.literal("")).optional(),
      is_published: z.string().optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!v.success) return { error: v.error.issues[0].message };
  const d = v.data;
  const supabase = await createClient();
  const prev = d.id ? (await supabase.from("testimonials").select("*").eq("id", d.id).single()).data : null;
  const row = {
    author_name: d.author_name,
    author_detail: loc(prev?.author_detail, d.author_detail ?? ""),
    quote: loc(prev?.quote, d.quote),
    country_id: d.country_id || null,
    photo_url: d.photo_url || null,
    is_published: d.is_published === "on",
  };
  const { error } = prev
    ? await supabase.from("testimonials").update(row).eq("id", prev.id)
    : await supabase.from("testimonials").insert({ ...row, sort_order: 99 });
  if (error) return { error: error.message };
  refreshPublic();
  revalidatePath("/admin/temoignages");
  return { success: "Témoignage enregistré." };
}

export async function deleteTestimonial(id: string) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from("testimonials").delete().eq("id", id);
  refreshPublic();
  revalidatePath("/admin/temoignages");
}

export async function moveSimple(table: "testimonials" | "faqs" | "site_stats", id: string, dir: -1 | 1) {
  await assertStaff();
  const supabase = await createClient();
  const { data } = await supabase.from(table).select("id, sort_order").order("sort_order");
  await swap(supabase, table, (data ?? []) as Sortable[], id, dir);
  refreshPublic();
  revalidatePath("/admin", "layout");
}

export async function saveFaq(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const id = String(form.get("id") ?? "");
  const question = String(form.get("question") ?? "").trim();
  if (question.length < 5) return { error: "Question trop courte" };
  const answer = cleanHtml(String(form.get("answer") ?? ""));
  const supabase = await createClient();
  const prev = id ? (await supabase.from("faqs").select("*").eq("id", id).single()).data : null;
  const row = { question: loc(prev?.question, question), answer: loc(prev?.answer, answer), is_published: form.get("is_published") === "on" };
  const { error } = prev ? await supabase.from("faqs").update(row).eq("id", id) : await supabase.from("faqs").insert({ ...row, sort_order: 99 });
  if (error) return { error: error.message };
  refreshPublic();
  revalidatePath("/admin/faq");
  return { success: "Question enregistrée." };
}

export async function deleteFaq(id: string) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from("faqs").delete().eq("id", id);
  refreshPublic();
  revalidatePath("/admin/faq");
}

export async function saveStat(_: AdminState, form: FormData): Promise<AdminState> {
  await assertStaff();
  const v = z
    .object({
      id: z.string().optional(),
      key: z.string().regex(/^[a-z0-9_-]+$/, "Clé : minuscules, chiffres, tirets"),
      label: z.string().trim().min(2),
      value: z.coerce.number().int().min(0),
      prefix: z.string().max(5).optional(),
      suffix: z.string().max(5).optional(),
      is_visible: z.string().optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!v.success) return { error: v.error.issues[0].message };
  const d = v.data;
  const supabase = await createClient();
  const prev = d.id ? (await supabase.from("site_stats").select("*").eq("id", d.id).single()).data : null;
  const row = { key: d.key, label: loc(prev?.label, d.label), value: d.value, prefix: d.prefix ?? "", suffix: d.suffix ?? "", is_visible: d.is_visible === "on" };
  const { error } = prev ? await supabase.from("site_stats").update(row).eq("id", prev.id) : await supabase.from("site_stats").insert({ ...row, sort_order: 99 });
  if (error) return { error: error.code === "23505" ? "Cette clé existe déjà." : error.message };
  refreshPublic();
  revalidatePath("/admin/chiffres");
  return { success: "Chiffre enregistré." };
}

export async function deleteStat(id: string) {
  await assertStaff();
  const supabase = await createClient();
  await supabase.from("site_stats").delete().eq("id", id);
  refreshPublic();
  revalidatePath("/admin/chiffres");
}

export async function saveContactSettings(_: AdminState, form: FormData): Promise<AdminState> {
  const me = await assertStaff();
  if (me.role !== "super_admin") return { error: "Réservé au super-admin" };
  const f = Object.fromEntries(form) as Record<string, string>;
  const supabase = await createClient();
  const { error } = await supabase.from("site_settings").upsert([
    { key: "contact", value: { phone: f.phone, whatsapp: f.whatsapp.replace(/\D/g, ""), phone2: f.phone2, whatsapp2: (f.whatsapp2 ?? "").replace(/\D/g, ""), email: f.email, address: f.address, hours: f.hours }, is_public: true },
    { key: "social", value: { facebook: f.facebook, instagram: f.instagram, tiktok: f.tiktok, linkedin: f.linkedin }, is_public: true },
  ]);
  if (error) return { error: error.message };
  refreshPublic();
  return { success: "Réglages enregistrés." };
}
