import {
  getQueryParam,
  handleOptions,
  mapPostgresError,
  requireIntegrationApiKey,
  sendJson,
} from "./_lib/auth.js";
import { getSupabaseAdmin } from "./_lib/supabase.js";
import type { ApiRequest, ApiResponse } from "./_lib/types.js";

const ADMISSION_SELECT = `
  id, patient_id, doctor_id, bed_id, ward_name, admission_date,
  discharge_date, status, reason, discharge_summary, created_at, updated_at,
  patient:patients(id, patient_number, full_name, phone, blood_group),
  doctor:doctors(id, doctor_number, full_name, department),
  bed:beds(id, ward_name, room_number, bed_number, floor, bed_type, status)
`;

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res, "GET")) return;

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, OPTIONS");
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }

  if (!requireIntegrationApiKey(req, res)) return;

  try {
    const supabase = getSupabaseAdmin();
    const statusParam = getQueryParam(req, "status") ?? "admitted";

    let query = supabase
      .from("admissions")
      .select(ADMISSION_SELECT)
      .order("admission_date", { ascending: false });

    if (statusParam !== "all") {
      query = query.eq("status", statusParam);
    }

    const { data, error } = await query;
    if (error) {
      const mapped = mapPostgresError(error, "Failed to fetch admissions.");
      sendJson(res, mapped.status, { error: mapped.message });
      return;
    }

    sendJson(res, 200, { admissions: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch admissions.";
    sendJson(res, 500, { error: message });
  }
}
