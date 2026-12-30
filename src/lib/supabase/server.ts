import { createClient } from "@supabase/supabase-js";

/**
 * Server-side Supabase service client.
 * WARNING: Only import inside Server Components / Route Handlers. Never expose SERVICE_ROLE_KEY to clients.
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
