/**
 * Clientul Supabase (0.3.0), folosit numai în browser: formularul „Contact” și panoul /admin/.
 * Adresa proiectului și cheia publică („publishable”) vin din variabile de mediu, nu din cod:
 * - local: fișierul `.env` (exclus din Git; model în `.env.example`);
 * - Netlify: setate numai pentru contextul deploy-preview.
 * Cheia publică poate apărea în browser; accesul la date e controlat de regulile RLS din baza de date.
 * Cheia `service_role` / „secret” nu se folosește niciodată în site.
 */
import { createClient } from '@supabase/supabase-js';
import type { SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.PUBLIC_SUPABASE_URL as string | undefined;
const key = import.meta.env.PUBLIC_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabaseConfigured = Boolean(url && key);

let client: SupabaseClient | null = null;

/** Clientul, sau null dacă proiectul nu e configurat (de exemplu, un build fără variabilele de mediu). */
export function supabase(): SupabaseClient | null {
  if (!supabaseConfigured) return null;
  client ??= createClient(url!, key!, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'voya-admin-auth' } });
  return client;
}
