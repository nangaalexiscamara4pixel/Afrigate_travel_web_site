import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { supabaseAnonKey, supabaseUrl } from "./env";

/**
 * Client anonyme sans cookies, pour lire le contenu public (soumis à la RLS).
 * N'utilise pas la session : les pages restent statiques et mises en cache.
 */
export function createPublicClient() {
  return createClient<Database>(supabaseUrl, supabaseAnonKey, { auth: { persistSession: false } });
}
