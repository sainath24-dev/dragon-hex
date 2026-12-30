import { createBrowserClient } from "@supabase/ssr";

/**
 * Browser Supabase client — active when DATA_BACKEND=supabase and env vars are provided.
 * Used for Realtime subscriptions on `tournaments`, `tournament_matches`, and `feed_events`.
 */
export function createSupabaseBrowserClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;
  return createBrowserClient(url, anonKey);
}
