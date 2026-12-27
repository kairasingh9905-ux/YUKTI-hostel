import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let cachedAdminClient: SupabaseClient | null = null;

/**
 * Server-only Supabase admin client using SUPABASE_SECRET_KEY.
 * Cached at module scope because persistSession/autoRefreshToken are disabled.
 * Never import this file in Client Components.
 */
export function createSupabaseAdminClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error("Admin client must never run in the browser.");
  }
  if (cachedAdminClient) {
    return cachedAdminClient;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!url || !secretKey) {
    throw new Error("Missing Supabase server configuration.");
  }
  cachedAdminClient = createClient(url, secretKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false
    }
  });
  return cachedAdminClient;
}
