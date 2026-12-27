import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? "";

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("your-project-id") &&
    !supabaseAnonKey.includes("your-anon-public-key") &&
    /^https?:\/\//i.test(supabaseUrl)
);

// Use a syntactically valid placeholder URL ONLY so createClient does not throw
// on module load when env vars are missing. All UI flows check `isSupabaseConfigured`
// and refuse to perform fake auth or fake data operations.
export const supabase: SupabaseClient = createClient(
  isSupabaseConfigured ? supabaseUrl : "https://unconfigured.invalid",
  isSupabaseConfigured ? supabaseAnonKey : "unconfigured-anon-key",
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);

export function getSupabaseConfigInfo() {
  return {
    configured: isSupabaseConfigured,
    urlPresent: Boolean(supabaseUrl && !supabaseUrl.includes("your-project-id")),
    keyPresent: Boolean(supabaseAnonKey && !supabaseAnonKey.includes("your-anon-public-key")),
    urlPreview: isSupabaseConfigured
      ? supabaseUrl.replace(/^https?:\/\//, "").split(".")[0] + "..."
      : null,
  };
}
