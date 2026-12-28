import {
  getQueryParam,
  handleOptions,
  isUuid,
  mapPostgresError,
  readJsonBody,
  requireIntegrationApiKey,
  sendJson,
} from "./_lib/auth.js";
import { getSupabaseAdmin } from "./_lib/supabase.js";
import { dispatchCoveWebhookNonBlocking } from "./_lib/webhook.js";
import type { ApiRequest, ApiResponse } from "./_lib/types.js";

const APPOINTMENT_SELECT = `
  id, patient_id, doctor_id, appointment_date, start_time, end_time,
  department, reason, status, notes, cancellation_reason, created_at, updated_at,
  patient:patients(id, patient_number, full_name, phone),
  doctor:doctors(id, doctor_number, full_name, department, specialization)
`;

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

function addMinutes(timeHms: string, minutes: number): string {
  const [h, m, s] = timeHms.split(":").map(Number);
  const total = Math.min(h * 60 + m + minutes, 23 * 60 + 59);
  const nh = Math.floor(total / 60);
  const nm = total % 60;
  return `${String(nh).padStart(2, "0")}:${String(nm).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res, "GET, POST")) return;

  if (req.method !== "GET" && req.method !== "POST") {
    res.setHeader("Allow", "GET, POST, OPTIONS");
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }

  if (!requireIntegrationApiKey(req, res)) return;

  try {
    const supabase = getSupabaseAdmin();

    if (req.method === "GET") {
      const patientId = getQueryParam(req, "patient_id");
      const doctorId = getQueryParam(req, "doctor_id");
      const appointmentDate = getQueryParam(req, "appointment_date");

      if (patientId && !isUuid(patientId)) {
        sendJson(res, 400, { error: "patient_id must be a valid UUID." });
        return;
      }
      if (doctorId && !isUuid(doctorId)) {
        sendJson(res, 400, { error: "doctor_id must be a valid UUID." });
        return;
      }
      if (appointmentDate && !isIsoDate(appointmentDate)) {
        sendJson(res, 400, { error: "appointment_date must be in YYYY-MM-DD format." });
        return;
      }

      let query = supabase
        .from("appointments")
        .select(APPOINTMENT_SELECT)
        .order("appointment_date", { ascending: true })
        .order("start_time", { ascending: true });

      if (patientId) query = query.eq("patient_id", patientId);
      if (doctorId) query = query.eq("doctor_id", doctorId);
      if (appointmentDate) query = query.eq("appointment_date", appointmentDate);

      const { data, error } = await query;
      if (error) {
        const mapped = mapPostgresError(error, "Failed to fetch appointments.");
        sendJson(res, mapped.status, { error: mapped.message });
        return;
      }

      sendJson(res, 200, { appointments: data ?? [] });
      return;
    }

    // POST /api/integration/appointments
    let body: Record<string, unknown>;
    try {
      body = await readJsonBody<Record<string, unknown>>(req);
    } catch {
      sendJson(res, 400, { error: "Invalid JSON request body." });
      return;
    }

    const patientId = typeof body.patient_id === "string" ? body.patient_id.trim() : "";
    const doctorId = typeof body.doctor_id === "string" ? body.doctor_id.trim() : "";
    const appointmentDate =
      typeof body.appointment_date === "string" ? body.appointment_date.trim() : "";
    const rawStartTime = typeof body.start_time === "string" ? body.start_time.trim() : "";
    const rawEndTime = typeof body.end_time === "string" ? body.end_time.trim() : "";

    if (!isUuid(patientId)) {
      sendJson(res, 400, { error: "Valid patient_id UUID is required." });
      return;
    }
    if (!isUuid(doctorId)) {
      sendJson(res, 400, { error: "Valid doctor_id UUID is required." });
      return;
    }
    if (!isIsoDate(appointmentDate)) {
      sendJson(res, 400, { error: "appointment_date is required in YYYY-MM-DD format." });
      return;
    }

    const startTime = normalizeTime(rawStartTime);
    if (!startTime) {
      sendJson(res, 400, { error: "start_time is required in HH:MM or HH:MM:SS format." });
      return;
    }

    const endTime = rawEndTime ? normalizeTime(rawEndTime) : addMinutes(startTime, 30);
    if (!endTime || endTime <= startTime) {
      sendJson(res, 400, { error: "end_time must be a valid time after start_time." });
      return;
    }

    // Pre-check slot conflict on (doctor_id, appointment_date, start_time)
    const { data: conflicts, error: conflictError } = await supabase
      .from("appointments")
      .select("id, start_time, end_time, status")
      .eq("doctor_id", doctorId)
      .eq("appointment_date", appointmentDate)
      .eq("start_time", startTime)
      .not("status", "in", "(cancelled,no_show)");

    if (conflictError) {
      const mapped = mapPostgresError(conflictError, "Failed to verify slot availability.");
      sendJson(res, mapped.status, { error: mapped.message });
      return;
    }

    if (conflicts && conflicts.length > 0) {
      sendJson(res, 409, {
        error: "Scheduling conflict: this doctor already has an appointment booked for the selected slot.",
        conflict_id: conflicts[0].id,
      });
      return;
    }

    // Resolve department from doctor record if omitted
    let department = typeof body.department === "string" ? body.department.trim() : "";
    if (!department) {
      const { data: doctor } = await supabase
        .from("doctors")
        .select("department")
        .eq("id", doctorId)
        .maybeSingle();
      department = doctor?.department ?? "General";
    }

    const reason =
      typeof body.reason === "string" && body.reason.trim().length >= 2
        ? body.reason.trim()
        : "General consultation";

    const { data, error } = await supabase
      .from("appointments")
      .insert({
        patient_id: patientId,
        doctor_id: doctorId,
        appointment_date: appointmentDate,
        start_time: startTime,
        end_time: endTime,
        department,
        reason,
        status: "confirmed",
        notes: typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : null,
      })
      .select(APPOINTMENT_SELECT)
      .single();

    if (error) {
      const mapped = mapPostgresError(error, "Failed to create appointment.");
      sendJson(res, mapped.status, { error: mapped.message });
      return;
    }

    // Non-blocking outbound webhook notification to Cove
    dispatchCoveWebhookNonBlocking({
      event: "appointments.created",
      table: "appointments",
      record: data as unknown as Record<string, unknown>,
    });

    sendJson(res, 201, { appointment: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected appointments API error.";
    sendJson(res, 500, { error: message });
  }
}
