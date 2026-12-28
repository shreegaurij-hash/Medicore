import { timingSafeEqual } from "node:crypto";
import { getIntegrationEnv } from "./env.js";
import type { ApiRequest, ApiResponse } from "./types.js";

export function applyCorsHeaders(res: ApiResponse, methods: string) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", `${methods}, OPTIONS`);
  res.setHeader(
    "Access-Control-Allow-Headers",
    "Content-Type, x-api-key, Authorization"
  );
}

export function handleOptions(req: ApiRequest, res: ApiResponse, methods: string): boolean {
  applyCorsHeaders(res, methods);
  if (req.method === "OPTIONS") {
    res.statusCode = 204;
    res.end();
    return true;
  }
  return false;
}

export function sendJson(res: ApiResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(payload));
}

export function getQueryParam(req: ApiRequest, key: string): string | undefined {
  const fromQuery = req.query?.[key];
  if (typeof fromQuery === "string") return fromQuery.trim() || undefined;
  if (Array.isArray(fromQuery) && typeof fromQuery[0] === "string") {
    return fromQuery[0].trim() || undefined;
  }
  if (req.url) {
    try {
      const parsed = new URL(req.url, "http://localhost");
      const val = parsed.searchParams.get(key);
      return val?.trim() || undefined;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export function getHeader(req: ApiRequest, name: string): string | undefined {
  const lower = name.toLowerCase();
  const raw = req.headers[lower];
  if (typeof raw === "string") return raw.trim() || undefined;
  if (Array.isArray(raw) && typeof raw[0] === "string") return raw[0].trim() || undefined;
  return undefined;
}

export function secureCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Verifies the `x-api-key` header against `MEDICORE_INTEGRATION_API_KEY`.
 * Returns true if authorized; otherwise writes a 401/500 JSON response and returns false.
 */
export function requireIntegrationApiKey(req: ApiRequest, res: ApiResponse): boolean {
  const { integrationApiKey } = getIntegrationEnv();

  if (!integrationApiKey) {
    sendJson(res, 500, {
      error: "Server misconfiguration: MEDICORE_INTEGRATION_API_KEY is not configured.",
    });
    return false;
  }

  const provided = getHeader(req, "x-api-key");
  if (!provided || !secureCompare(provided, integrationApiKey)) {
    sendJson(res, 401, { error: "Unauthorized: invalid or missing x-api-key header." });
    return false;
  }

  return true;
}

export async function readJsonBody<T = Record<string, unknown>>(req: ApiRequest): Promise<T> {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === "string") {
      return (req.body.trim() ? JSON.parse(req.body) : {}) as T;
    }
    if (typeof req.body === "object") {
      return req.body as T;
    }
  }

  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {} as T;
  return JSON.parse(raw) as T;
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

export function mapPostgresError(
  error: { code?: string; message?: string; details?: string } | null | undefined,
  fallback = "Database request failed."
): { status: number; message: string } {
  const code = error?.code;
  const msg = error?.message ?? fallback;

  if (code === "23505" || code === "23P01") {
    return { status: 409, message: msg };
  }
  if (code === "22P02" || code === "23502" || code === "23514" || code === "23503") {
    return { status: 400, message: msg };
  }
  if (code === "PGRST116") {
    return { status: 404, message: "Record not found." };
  }
  return { status: 500, message: msg || fallback };
}
