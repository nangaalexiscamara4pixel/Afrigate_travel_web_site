export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Faux tant que .env.local n'est pas renseigné : le site tourne alors sur les données de démo. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);
