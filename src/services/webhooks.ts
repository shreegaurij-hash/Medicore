import { supabase } from "@/integrations/supabase/client";

export type WebhookTable = "appointments" | "doctors" | "beds" | "admissions";

export interface OutboundWebhookInput {
  event: string;
  table: WebhookTable;
  record: Record<string, unknown>;
}

/**
 * Triggers a non-blocking outbound Cove webhook via the server-side relay
 * (/api/integration/webhooks/dispatch). Never throws and never blocks UI mutations.
 * No webhook URL or secret is ever exposed to the browser bundle.
 */
export function notifyCoveWebhook(payload: OutboundWebhookInput): void {
  void (async () => {
    try {
      const { data } = await supabase.auth.getSession();
      const accessToken = data.session?.access_token;
      if (!accessToken) return;

      await fetch("/api/integration/webhooks/dispatch", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
        keepalive: true,
      });
    } catch (err) {
      // Intentionally non-blocking: webhook failures must never break hospital workflows
      console.warn(`[MediCore] Non-blocking webhook "${payload.event}" failed:`, err);
    }
  })();
}
