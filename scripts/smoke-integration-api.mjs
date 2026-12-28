/**
 * Optional live smoke test against a running MediCore deployment (e.g. Vercel or `vercel dev`).
 *
 * Usage:
 *   $env:MEDICORE_BASE_URL="https://your-medicore.vercel.app"
 *   $env:MEDICORE_INTEGRATION_API_KEY="your-key"
 *   node scripts/smoke-integration-api.mjs
 */

const baseUrl = (process.env.MEDICORE_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const apiKey = process.env.MEDICORE_INTEGRATION_API_KEY ?? "";

async function request(path, options = {}) {
  const headers = {
    ...(options.headers ?? {}),
    ...(apiKey && path !== "/api/integration/health" ? { "x-api-key": apiKey } : {}),
  };
  const res = await fetch(`${baseUrl}${path}`, { ...options, headers });
  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = text;
  }
  return { status: res.status, json };
}

const checks = [
  ["GET /api/integration/health", "/api/integration/health"],
  ["GET /api/integration/doctors", "/api/integration/doctors"],
  ["GET /api/integration/patients", "/api/integration/patients"],
  ["GET /api/integration/appointments", "/api/integration/appointments"],
  ["GET /api/integration/beds", "/api/integration/beds"],
  ["GET /api/integration/admissions", "/api/integration/admissions"],
];

let failed = false;
for (const [label, path] of checks) {
  const { status, json } = await request(path);
  const ok = status >= 200 && status < 300;
  console.log(`${ok ? "PASS" : "FAIL"} ${label} -> HTTP ${status}`);
  if (!ok) {
    console.error("  Response:", json);
    failed = true;
  }
}

if (failed) {
  process.exit(1);
}
