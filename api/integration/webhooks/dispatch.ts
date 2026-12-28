import {
  getHeader,
  handleOptions,
  readJsonBody,
  secureCompare,
  sendJson,
} from "../_lib/auth.js";
import { getIntegrationEnv } from "../_lib/env.js";
import { getSupabaseAdmin } from "../_lib/supabase.js";
import { dispatchCoveWebhook, type CoveWebhookTable } from "../_lib/webhook.js";
import type { ApiRequest, ApiResponse } from "../_lib/types.js";

const ALLOWED_TABLES = new Set<CoveWebhookTable>([
  "appointments",
  "doctors",
  "beds",
  "admissions",
]);

/**
 * Internal server-side relay so the MediCore browser frontend can trigger
 * outbound Cove webhooks after Supabase mutations without exposing
 * COVE_WEBHOOK_URL or COVE_WEBHOOK_SECRET to the client bundle.
 *
 * Accepts either:
 *  - `x-api-key` matching `MEDICORE_INTEGRATION_API_KEY`, OR
 *  - `Authorization: Bearer <supabase-user-access-token>` verified via Supabase Auth.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res, "POST")) return;

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }

  const { integrationApiKey } = getIntegrationEnv();
  const providedApiKey = getHeader(req, "x-api-key");
  const authHeader = getHeader(req, "authorization");

  let authorized = false;

  if (providedApiKey && integrationApiKey && secureCompare(providedApiKey, integrationApiKey)) {
    authorized = true;
  } else if (authHeader?.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token) {
      try {
        const supabase = getSupabaseAdmin();
        const { data, error } = await supabase.auth.getUser(token);
        if (!error && data.user) {
          authorized = true;
        }
      } catch (err) {
        console.warn("[MediCore Webhook Relay] Token verification failed:", err);
      }
    }
  }

  if (!authorized) {
    sendJson(res, 401, { error: "Unauthorized: provide a valid Supabase Bearer token or x-api-key." });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody<Record<string, unknown>>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON request body." });
    return;
  }

  const event = typeof body.event === "string" ? body.event.trim() : "";
  const table = typeof body.table === "string" ? body.table.trim() : "";
  const record =
    body.record && typeof body.record === "object" && !Array.isArray(body.record)
      ? (body.record as Record<string, unknown>)
      : null;

  if (!event || !ALLOWED_TABLES.has(table as CoveWebhookTable) || !record) {
    sendJson(res, 400, {
      error: "Invalid webhook payload. Requires event, allowed table (appointments, doctors, beds, admissions), and record object.",
    });
    return;
  }

  const result = await dispatchCoveWebhook({
    event,
    table: table as CoveWebhookTable,
    record,
  });

  sendJson(res, 200, { ok: true, delivered: result.sent, status: result.status, reason: result.reason });
}
