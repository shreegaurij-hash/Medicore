import { handleOptions, sendJson } from "./_lib/auth.js";
import type { ApiRequest, ApiResponse } from "./_lib/types.js";

export default function handler(req: ApiRequest, res: ApiResponse) {
  if (handleOptions(req, res, "GET")) return;

  if (req.method !== "GET") {
    res.setHeader("Allow", "GET, OPTIONS");
    sendJson(res, 405, { error: "Method not allowed." });
    return;
  }

  sendJson(res, 200, { ok: true, service: "medicore-hms" });
}
