import {
  getQueryParam,
  handleOptions,
  mapPostgresError,
  readJsonBody,
  requireIntegrationApiKey,
  sendJson,
} from "./_lib/auth.js";
import { getSupabaseAdmin } from "./_lib/supabase.js";
import type { ApiRequest, ApiResponse } from "./_lib/types.js";

const PATIENT_SELECT =
  "id, patient_number, full_name, date_of_birth, gender, blood_group, phone, email, address, emergency_contact_name, emergency_contact_phone, known_allergies, chronic_conditions, notes, is_archived, registration_date, created_at, updated_at";

const VALID_GENDERS = new Set(["male", "female", "other", "prefer_not_to_say"]);
const VALID_BLOOD_GROUPS = new Set([
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
  "Unknown",
]);

function normalizePhoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value));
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
      const phone = getQueryParam(req, "phone");
      const patientNumber = getQueryParam(req, "patient_number");

      let query = supabase
        .from("patients")
        .select(PATIENT_SELECT)
        .eq("is_archived", false)
        .order("registration_date", { ascending: false });

      if (patientNumber) {
        query = query.ilike("patient_number", patientNumber);
      }

      if (phone) {
        query = query.ilike("phone", `%${phone}%`);
      }

      const { data, error } = await query;
      if (error) {
        const mapped = mapPostgresError(error, "Failed to fetch patients.");
        sendJson(res, mapped.status, { error: mapped.message });
        return;
      }

      let rows = data ?? [];

      // Fallback digit-only match if exact substring found nothing (e.g. "+15551001" vs "+1-555-1001")
      if (phone && rows.length === 0) {
        const needle = normalizePhoneDigits(phone);
        if (needle.length >= 4) {
          const { data: allRows, error: fallbackError } = await supabase
            .from("patients")
            .select(PATIENT_SELECT)
            .eq("is_archived", false);
          if (!fallbackError && allRows) {
            rows = allRows.filter((row) =>
              normalizePhoneDigits(String(row.phone ?? "")).includes(needle)
            );
          }
        }
      }

      sendJson(res, 200, { patients: rows });
      return;
    }

    // POST /api/integration/patients
    let body: Record<string, unknown>;
    try {
      body = await readJsonBody<Record<string, unknown>>(req);
    } catch {
      sendJson(res, 400, { error: "Invalid JSON request body." });
      return;
    }

    const fullName = typeof body.full_name === "string" ? body.full_name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const dateOfBirth = typeof body.date_of_birth === "string" ? body.date_of_birth.trim() : "";

    if (fullName.length < 2) {
      sendJson(res, 400, { error: "full_name is required and must be at least 2 characters." });
      return;
    }
    if (phone.length < 6) {
      sendJson(res, 400, { error: "phone is required and must be at least 6 characters." });
      return;
    }
    if (!dateOfBirth || !isIsoDate(dateOfBirth)) {
      sendJson(res, 400, { error: "date_of_birth is required in YYYY-MM-DD format." });
      return;
    }

    const gender =
      typeof body.gender === "string" && VALID_GENDERS.has(body.gender)
        ? body.gender
        : "prefer_not_to_say";
    const bloodGroup =
      typeof body.blood_group === "string" && VALID_BLOOD_GROUPS.has(body.blood_group)
        ? body.blood_group
        : "Unknown";

    const knownAllergies = Array.isArray(body.known_allergies)
      ? body.known_allergies.filter((item): item is string => typeof item === "string" && item.trim().length > 0).map((s) => s.trim())
      : [];

    const providedPatientNumber =
      typeof body.patient_number === "string" && body.patient_number.trim()
        ? body.patient_number.trim()
        : undefined;

    const payload: Record<string, unknown> = {
      full_name: fullName,
      phone,
      date_of_birth: dateOfBirth,
      gender,
      blood_group: bloodGroup,
      email: typeof body.email === "string" && body.email.trim() ? body.email.trim() : null,
      address: typeof body.address === "string" && body.address.trim() ? body.address.trim() : null,
      emergency_contact_name:
        typeof body.emergency_contact_name === "string" && body.emergency_contact_name.trim()
          ? body.emergency_contact_name.trim()
          : null,
      emergency_contact_phone:
        typeof body.emergency_contact_phone === "string" && body.emergency_contact_phone.trim()
          ? body.emergency_contact_phone.trim()
          : null,
      known_allergies: knownAllergies,
      chronic_conditions:
        typeof body.chronic_conditions === "string" && body.chronic_conditions.trim()
          ? body.chronic_conditions.trim()
          : null,
      notes: typeof body.notes === "string" && body.notes.trim() ? body.notes.trim() : null,
    };

    if (providedPatientNumber) {
      payload.patient_number = providedPatientNumber;
    }

    const { data, error } = await supabase
      .from("patients")
      .insert(payload)
      .select(PATIENT_SELECT)
      .single();

    if (error) {
      const mapped = mapPostgresError(error, "Failed to create patient.");
      sendJson(res, mapped.status, { error: mapped.message });
      return;
    }

    sendJson(res, 201, { patient: data });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected patients API error.";
    sendJson(res, 500, { error: message });
  }
}
