import {
  getQueryParam,
  handleOptions,
  mapPostgresError,
  requireIntegrationApiKey,
  sendJson,
} from "./_lib/auth.js";
import { getSupabaseAdmin } from "./_lib/supabase.js";
import type { ApiRequest, ApiResponse } from "./_lib/types.js";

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
    const department = getQueryParam(req, "department");
    const availability = getQueryParam(req, "availability");

    let query = supabase
      .from("doctors")
      .select(
        "id, doctor_number, full_name, specialization, department, consultation_fee, availability, working_days, is_active"
      )
      .eq("is_active", true)
      .order("full_name", { ascending: true });

    if (department) {
      query = query.ilike("department", department);
    }
    if (availability) {
      query = query.eq("availability", availability);
    }

    const { data, error } = await query;
    if (error) {
      const mapped = mapPostgresError(error, "Failed to fetch active doctors.");
      sendJson(res, mapped.status, { error: mapped.message });
      return;
    }

    sendJson(res, 200, { doctors: data ?? [] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch doctors.";
    sendJson(res, 500, { error: message });
  }
}
