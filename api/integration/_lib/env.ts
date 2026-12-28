export interface IntegrationEnv {
  supabaseUrl: string;
  supabaseServiceRoleKey: string;
  supabaseAnonKey: string;
  integrationApiKey: string;
  coveWebhookUrl: string;
  coveWebhookSecret: string;
}

export function getIntegrationEnv(): IntegrationEnv {
  const supabaseUrl = (
    process.env.SUPABASE_URL ??
    process.env.VITE_SUPABASE_URL ??
    ""
  ).trim();
  const supabaseServiceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? "").trim();
  const supabaseAnonKey = (
    process.env.SUPABASE_ANON_KEY ??
    process.env.VITE_SUPABASE_ANON_KEY ??
    ""
  ).trim();
  const integrationApiKey = (process.env.MEDICORE_INTEGRATION_API_KEY ?? "").trim();
  const coveWebhookUrl = (process.env.COVE_WEBHOOK_URL ?? "").trim();
  const coveWebhookSecret = (process.env.COVE_WEBHOOK_SECRET ?? "").trim();

  return {
    supabaseUrl,
    supabaseServiceRoleKey,
    supabaseAnonKey,
    integrationApiKey,
    coveWebhookUrl,
    coveWebhookSecret,
  };
}
