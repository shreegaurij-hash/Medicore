import { createHmac } from "node:crypto";
import { getIntegrationEnv } from "./env.js";

export type CoveWebhookTable = "appointments" | "doctors" | "beds" | "admissions";

export interface CoveWebhookPayload {
  event: string;
  table: CoveWebhookTable;
  record: Record<string, unknown>;
}

/**
 * Dispatches an outbound webhook POST to COVE_WEBHOOK_URL.
 * Designed to be non-blocking and failure-tolerant: errors are logged
 * and never thrown back to callers.
 */
export async function dispatchCoveWebhook(
  payload: CoveWebhookPayload,
  fetchImpl: typeof fetch = fetch
): Promise<{ sent: boolean; status?: number; reason?: string }> {
  const { coveWebhookUrl, coveWebhookSecret } = getIntegrationEnv();

  if (!coveWebhookUrl) {
    return { sent: false, reason: "COVE_WEBHOOK_URL is not configured." };
  }

  const body = JSON.stringify({
    event: payload.event,
    table: payload.table,
    record: payload.record,
  });

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "User-Agent": "MediCore-HMS-Webhook/1.0",
  };

  if (coveWebhookSecret) {
    headers["x-webhook-secret"] = coveWebhookSecret;
    const signature = createHmac("sha256", coveWebhookSecret)
      .update(body)
      .digest("hex");
    headers["x-cove-signature"] = `sha256=${signature}`;
  }

  try {
    const response = await fetchImpl(coveWebhookUrl, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(5000),
    });

    if (!response.ok) {
      console.warn(
        `[MediCore Webhook] Cove responded with HTTP ${response.status} for event "${payload.event}"`
      );
      return { sent: false, status: response.status, reason: `HTTP ${response.status}` };
    }

    return { sent: true, status: response.status };
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.warn(`[MediCore Webhook] Failed to deliver "${payload.event}" to Cove:`, reason);
    return { sent: false, reason };
  }
}

/**
 * Fire-and-forget wrapper so API routes never block on outbound webhook latency
 * while still logging failures.
 */
export function dispatchCoveWebhookNonBlocking(payload: CoveWebhookPayload): void {
  void dispatchCoveWebhook(payload);
}
