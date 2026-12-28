import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getIntegrationEnv } from "./env.js";

let cachedAdminClient: SupabaseClient | null = null;
let cachedUrl = "";
let cachedKey = "";

/**
 * Returns a server-only Supabase client authenticated with SUPABASE_SERVICE_ROLE_KEY.
 * Must NEVER be imported from frontend code.
 */
export function getSupabaseAdmin(): SupabaseClient {
  const { supabaseUrl, supabaseServiceRoleKey } = getIntegrationEnv();

  if (!supabaseUrl || !/^https?:\/\//i.test(supabaseUrl)) {
    throw new Error("Server misconfiguration: SUPABASE_URL (or VITE_SUPABASE_URL) is missing or invalid.");
  }
  if (!supabaseServiceRoleKey) {
    throw new Error("Server misconfiguration: SUPABASE_SERVICE_ROLE_KEY is missing.");
  }

  if (
    cachedAdminClient &&
    cachedUrl === supabaseUrl &&
    cachedKey === supabaseServiceRoleKey
  ) {
    return cachedAdminClient;
  }

  cachedUrl = supabaseUrl;
  cachedKey = supabaseServiceRoleKey;
  cachedAdminClient = createClient(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  return cachedAdminClient;
}
