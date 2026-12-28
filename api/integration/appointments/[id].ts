import {
  getQueryParam,
  handleOptions,
  isUuid,
  mapPostgresError,
  readJsonBody,
  requireIntegrationApiKey,
  sendJson,
} from "../_lib/auth.js";
import { getSupabaseAdmin } from "../_lib/supabase.js";
import { dispatchCoveWebhookNonBlocking } from "../_lib/webhook.js";
import type { ApiRequest, ApiResponse } from "../_lib/types.js";

const APPOINTMENT_SELECT = `
  id, patient_id, doctor_id, appointment_date, start_time, end_time,
  department, reason, status, notes, cancellation_reason, created_at, updated_at,
  patient:patients(id, patient_number, full_name, phone),
  doctor:doctors(id, doctor_number, full_name, department, specialization)
`;

const ALLOWED_STATUSES = new Set([
  "scheduled",
  "confirmed",
  "checked_in",
  "completed",
  "cancelled",
  "no_show",
]);

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
}

function normalizeTime(value: string): string | null {
  const match = value.trim().match(/^(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  const ss = match[3] ? Number(match[3]) : 0;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59 || ss < 0 || ss > 59) return null;
  return `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}:${String(ss).padStart(2, "0")}`;
}

function extractAppointmentId(req: ApiRequest): string | undefined {
  const fromQuery = getQueryParam(req, "id");
  if (fromQuery) return fromQuery;

  if (req.url) {
    try {
      const pathname = new URL(req.url, "http://localhost").pathname;
      const segments = pathname.split("/").filter(Boolean);
      const last = segments[segments.length - 1];
      if (last && last !== "appointments") return last;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res, "PATCH")) return;

  if (req.method !== "PATCH") {
    res.setHeader("Allow", "PATCH, OPTIONS");
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }

  if (!requireIntegrationApiKey(req, res)) return;

  const id = extractAppointmentId(req);
  if (!id || !isUuid(id)) {
    sendJson(res, 400, { error: "Valid appointment ID UUID is required." });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody<Record<string, unknown>>(req);
  } catch {
    sendJson(res, 400, { error: "Invalid JSON request body." });
    return;
  }

  const updates: Record<string, unknown> = {};

  if (body.appointment_date !== undefined) {
    if (typeof body.appointment_date !== "string" || !isIsoDate(body.appointment_date.trim())) {
      sendJson(res, 400, { error: "appointment_date must be in YYYY-MM-DD format." });
      return;
    }
    updates.appointment_date = body.appointment_date.trim();
  }

  if (body.start_time !== undefined) {
    const start = typeof body.start_time === "string" ? normalizeTime(body.start_time) : null;
    if (!start) {
      sendJson(res, 400, { error: "start_time must be in HH:MM or HH:MM:SS format." });
      return;
    }
    updates.start_time = start;
  }

  if (body.end_time !== undefined) {
    const end = typeof body.end_time === "string" ? normalizeTime(body.end_time) : null;
    if (!end) {
      sendJson(res, 400, { error: "end_time must be in HH:MM or HH:MM:SS format." });
      return;
    }
    updates.end_time = end;
  }

  if (body.status !== undefined) {
    if (typeof body.status !== "string" || !ALLOWED_STATUSES.has(body.status)) {
      sendJson(res, 400, {
        error: `status must be one of: ${Array.from(ALLOWED_STATUSES).join(", ")}.`,
      });
      return;
    }
    updates.status = body.status;
  }

  if (body.cancellation_reason !== undefined) {
    updates.cancellation_reason =
      typeof body.cancellation_reason === "string" && body.cancellation_reason.trim()
        ? body.cancellation_reason.trim()
        : null;
  }

  if (body.notes !== undefined) {
    updates.notes =
      typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : null;
  }

  if (Object.keys(updates).length === 0) {
    sendJson(res, 400, {
      error:
        "No valid updatable fields provided. Allowed: appointment_date, start_time, end_time, status, cancellation_reason, notes.",
    });
    return;
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("appointments")
      .update(updates)
      .eq("id", id)
      .select(APPOINTMENT_SELECT)
      .maybeSingle();

    if (error) {
      if (error.code === "22P02" && updates.status === "checked_in") {
        sendJson(res, 400, {
          error:
            "The appointment_status enum in Supabase does not yet include 'checked_in'. Run: ALTER TYPE appointment_status ADD VALUE IF NOT EXISTS 'checked_in';",
        });
        return;
      }
      const mapped = mapPostgresError(error, "Failed to update appointment.");
      sendJson(res, mapped.status, { error: mapped.message });
      return;
    }

    if (!data) {
      sendJson(res, 404, { error: "Appointment not found." });
      return;
    }

    const event =
      updates.status === "cancelled" ? "appointments.cancelled" : "appointments.updated";

    dispatchCoveWebhookNonBlocking({
      event,
      table: "appointments",
      record: data as unknown as Record<string, unknown>,
    });

    sendJson(res, 200, { appointment: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected appointment update error.";
    sendJson(res, 500, { error: message });
  }
}
