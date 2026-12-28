import {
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
    const { data, error } = await supabase
      .from("beds")
      .select("id, ward_name, room_number, bed_number, floor, bed_type, status, daily_rate, notes, updated_at")
      .order("ward_name", { ascending: true })
      .order("room_number", { ascending: true })
      .order("bed_number", { ascending: true });

    if (error) {
      const mapped = mapPostgresError(error, "Failed to fetch beds.");
      sendJson(res, mapped.status, { error: mapped.message });
      return;
    }

    const beds = data ?? [];
    const byWard: Record<
      string,
      { total: number; available: number; occupied: number; cleaning: number; maintenance: number }
    > = {};

    let available = 0;
    let occupied = 0;

    for (const bed of beds) {
      const ward = String(bed.ward_name);
      if (!byWard[ward]) {
        byWard[ward] = { total: 0, available: 0, occupied: 0, cleaning: 0, maintenance: 0 };
      }
      byWard[ward].total += 1;

      if (bed.status === "available") {
        available += 1;
        byWard[ward].available += 1;
      } else if (bed.status === "occupied") {
        occupied += 1;
        byWard[ward].occupied += 1;
      } else if (bed.status === "cleaning") {
        byWard[ward].cleaning += 1;
      } else if (bed.status === "maintenance") {
        byWard[ward].maintenance += 1;
      }
    }

    sendJson(res, 200, {
      beds,
      summary: {
        total: beds.length,
        available,
        occupied,
        by_ward: byWard,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to fetch beds.";
    sendJson(res, 500, { error: message });
  }
}
