import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createHmac } from "node:crypto";

import healthHandler from "../node_modules/.tmp/api-build/health.js";
import doctorsHandler from "../node_modules/.tmp/api-build/doctors.js";
import patientsHandler from "../node_modules/.tmp/api-build/patients.js";
import appointmentsHandler from "../node_modules/.tmp/api-build/appointments.js";
import appointmentByIdHandler from "../node_modules/.tmp/api-build/appointments/[id].js";
import bedsHandler from "../node_modules/.tmp/api-build/beds.js";
import admissionsHandler from "../node_modules/.tmp/api-build/admissions.js";
import webhookDispatchHandler from "../node_modules/.tmp/api-build/webhooks/dispatch.js";
import { dispatchCoveWebhook } from "../node_modules/.tmp/api-build/_lib/webhook.js";

function createMockReq({ method = "GET", url = "/", headers = {}, query = {}, body } = {}) {
  const normalizedHeaders = {};
  for (const [k, v] of Object.entries(headers)) {
    normalizedHeaders[k.toLowerCase()] = v;
  }
  const req = Readable.from([]);
  req.method = method;
  req.url = url;
  req.headers = normalizedHeaders;
  req.query = query;
  if (body !== undefined) {
    req.body = body;
  }
  return req;
}

function createMockRes() {
  const headers = {};
  let rawBody = "";
  return {
    statusCode: 200,
    headers,
    setHeader(name, value) {
      headers[name.toLowerCase()] = value;
    },
    getHeader(name) {
      return headers[name.toLowerCase()];
    },
    end(chunk = "") {
      rawBody += chunk;
    },
    json() {
      return rawBody ? JSON.parse(rawBody) : null;
    },
    text() {
      return rawBody;
    },
  };
}

/**
 * Sets up a fake Supabase PostgREST HTTP backend by intercepting global.fetch
 * for *.supabase.co calls, and records outbound Cove webhook POST calls.
 */
function setupMockEnvAndFetch(routes) {
  const savedEnv = { ...process.env };
  const savedFetch = globalThis.fetch;

  process.env.SUPABASE_URL = "https://mock-medicore.supabase.co";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "test-service-role-key";
  process.env.MEDICORE_INTEGRATION_API_KEY = "test-integration-secret-key";
  process.env.COVE_WEBHOOK_URL = "https://cove.test/api/hospital/medicore/webhook";
  process.env.COVE_WEBHOOK_SECRET = "test-webhook-secret";

  const capturedWebhooks = [];
  const capturedSupabaseRequests = [];

  globalThis.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input.url;

    if (url.startsWith("https://cove.test/")) {
      capturedWebhooks.push({
        url,
        method: init.method ?? "GET",
        headers: init.headers ?? {},
        body: init.body ? JSON.parse(init.body) : null,
        rawBody: init.body ?? "",
      });
      return new Response(JSON.stringify({ received: true }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }

    if (url.startsWith("https://mock-medicore.supabase.co/")) {
      const reqInfo = {
        url,
        method: init.method ?? "GET",
        headers: init.headers ?? {},
        body: init.body ? JSON.parse(init.body) : null,
      };
      capturedSupabaseRequests.push(reqInfo);

      const response = routes(reqInfo);
      return new Response(JSON.stringify(response.body), {
        status: response.status ?? 200,
        headers: {
          "Content-Type": "application/json",
          ...(response.headers ?? {}),
        },
      });
    }

    throw new Error(`Unexpected fetch URL in test: ${url}`);
  };

  return {
    capturedWebhooks,
    capturedSupabaseRequests,
    restore() {
      process.env = savedEnv;
      globalThis.fetch = savedFetch;
    },
  };
}

const API_KEY_HEADER = { "x-api-key": "test-integration-secret-key" };
const PATIENT_UUID = "20000000-0000-0000-0000-000000000001";
const DOCTOR_UUID = "10000000-0000-0000-0000-000000000001";
const APPT_UUID = "40000000-0000-0000-0000-000000000001";

test("GET /api/integration/health returns ok without requiring auth", () => {
  const req = createMockReq({ method: "GET", url: "/api/integration/health" });
  const res = createMockRes();
  healthHandler(req, res);
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.json(), { ok: true, service: "medicore-hms" });
});

test("Protected endpoints reject missing or invalid x-api-key with 401", async () => {
  const ctx = setupMockEnvAndFetch(() => ({ body: [] }));
  try {
    const handlers = [
      ["doctors", doctorsHandler],
      ["patients", patientsHandler],
      ["appointments", appointmentsHandler],
      ["beds", bedsHandler],
      ["admissions", admissionsHandler],
    ];

    for (const [name, fn] of handlers) {
      const reqMissing = createMockReq({ method: "GET", url: `/api/integration/${name}` });
      const resMissing = createMockRes();
      await fn(reqMissing, resMissing);
      assert.equal(resMissing.statusCode, 401, `${name} should reject missing API key`);

      const reqWrong = createMockReq({
        method: "GET",
        url: `/api/integration/${name}`,
        headers: { "x-api-key": "wrong-key" },
      });
      const resWrong = createMockRes();
      await fn(reqWrong, resWrong);
      assert.equal(resWrong.statusCode, 401, `${name} should reject wrong API key`);
    }
  } finally {
    ctx.restore();
  }
});

test("GET /api/integration/doctors returns active doctors with expected fields", async () => {
  const mockDoctor = {
    id: DOCTOR_UUID,
    doctor_number: "DOC-0201",
    full_name: "Dr. Priya Rao",
    specialization: "Interventional Cardiology",
    department: "Cardiology",
    consultation_fee: 220,
    availability: "available",
    working_days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    is_active: true,
  };
  const ctx = setupMockEnvAndFetch((req) => {
    assert.match(req.url, /is_active=eq\.true/);
    return { body: [mockDoctor] };
  });
  try {
    const req = createMockReq({
      method: "GET",
      url: "/api/integration/doctors",
      headers: API_KEY_HEADER,
    });
    const res = createMockRes();
    await doctorsHandler(req, res);
    assert.equal(res.statusCode, 200);
    assert.deepEqual(res.json(), { doctors: [mockDoctor] });
  } finally {
    ctx.restore();
  }
});

test("POST /api/integration/patients validates required fields and creates patient", async () => {
  const ctx = setupMockEnvAndFetch((req) => {
    if (req.method === "POST") {
      assert.equal(req.body.full_name, "Rohan Kulkarni");
      assert.equal(req.body.patient_number, undefined);
      return {
        status: 201,
        body: {
          id: PATIENT_UUID,
          patient_number: "PAT-01021",
          full_name: req.body.full_name,
          phone: req.body.phone,
          date_of_birth: req.body.date_of_birth,
        },
      };
    }
    return { body: [] };
  });
  try {
    // Missing required fields -> 400
    const badReq = createMockReq({
      method: "POST",
      url: "/api/integration/patients",
      headers: API_KEY_HEADER,
      body: { full_name: "Rohan Kulkarni" },
    });
    const badRes = createMockRes();
    await patientsHandler(badReq, badRes);
    assert.equal(badRes.statusCode, 400);

    // Valid creation -> 201
    const goodReq = createMockReq({
      method: "POST",
      url: "/api/integration/patients",
      headers: API_KEY_HEADER,
      body: {
        full_name: "Rohan Kulkarni",
        phone: "+1-555-0199",
        date_of_birth: "1992-05-10",
      },
    });
    const goodRes = createMockRes();
    await patientsHandler(goodReq, goodRes);
    assert.equal(goodRes.statusCode, 201);
    assert.equal(goodRes.json().patient.patient_number, "PAT-01021");
  } finally {
    ctx.restore();
  }
});

test("POST /api/integration/appointments returns 409 on conflict", async () => {
  const ctx = setupMockEnvAndFetch((req) => {
    if (req.method === "GET" && req.url.includes("/rest/v1/appointments")) {
      return {
        body: [{ id: APPT_UUID, start_time: "09:00:00", end_time: "09:30:00", status: "confirmed" }],
      };
    }
    throw new Error("Should not insert when a conflict exists");
  });
  try {
    const req = createMockReq({
      method: "POST",
      url: "/api/integration/appointments",
      headers: API_KEY_HEADER,
      body: {
        patient_id: PATIENT_UUID,
        doctor_id: DOCTOR_UUID,
        appointment_date: "2026-12-29",
        start_time: "09:00",
      },
    });
    const res = createMockRes();
    await appointmentsHandler(req, res);
    assert.equal(res.statusCode, 409);
    assert.equal(res.json().conflict_id, APPT_UUID);
  } finally {
    ctx.restore();
  }
});

test("POST /api/integration/appointments creates confirmed visit and sends Cove webhook", async () => {
  const createdRow = {
    id: APPT_UUID,
    patient_id: PATIENT_UUID,
    doctor_id: DOCTOR_UUID,
    appointment_date: "2026-12-30",
    start_time: "10:00:00",
    end_time: "10:30:00",
    department: "Cardiology",
    reason: "AI front-desk booking",
    status: "confirmed",
  };

  const ctx = setupMockEnvAndFetch((req) => {
    if (req.method === "GET" && req.url.includes("/rest/v1/appointments")) {
      return { body: [] };
    }
    if (req.method === "GET" && req.url.includes("/rest/v1/doctors")) {
      return { body: { department: "Cardiology" } };
    }
    if (req.method === "POST" && req.url.includes("/rest/v1/appointments")) {
      assert.equal(req.body.status, "confirmed");
      assert.equal(req.body.end_time, "10:30:00");
      return { status: 201, body: createdRow };
    }
    return { body: [] };
  });

  try {
    const req = createMockReq({
      method: "POST",
      url: "/api/integration/appointments",
      headers: API_KEY_HEADER,
      body: {
        patient_id: PATIENT_UUID,
        doctor_id: DOCTOR_UUID,
        appointment_date: "2026-12-30",
        start_time: "10:00",
        reason: "AI front-desk booking",
      },
    });
    const res = createMockRes();
    await appointmentsHandler(req, res);
    assert.equal(res.statusCode, 201);
    assert.equal(res.json().appointment.status, "confirmed");

    // Allow microtask tick for non-blocking webhook fetch
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(ctx.capturedWebhooks.length, 1);
    assert.equal(ctx.capturedWebhooks[0].body.event, "appointments.created");
    assert.equal(ctx.capturedWebhooks[0].body.table, "appointments");
    assert.equal(ctx.capturedWebhooks[0].headers["x-webhook-secret"], "test-webhook-secret");

    const expectedSig =
      "sha256=" +
      createHmac("sha256", "test-webhook-secret")
        .update(ctx.capturedWebhooks[0].rawBody)
        .digest("hex");
    assert.equal(ctx.capturedWebhooks[0].headers["x-cove-signature"], expectedSig);
  } finally {
    ctx.restore();
  }
});

test("PATCH /api/integration/appointments/[id] cancels and emits appointments.cancelled", async () => {
  const ctx = setupMockEnvAndFetch((req) => {
    assert.equal(req.method, "PATCH");
    assert.equal(req.body.status, "cancelled");
    return {
      body: {
        id: APPT_UUID,
        status: "cancelled",
        cancellation_reason: req.body.cancellation_reason,
      },
    };
  });

  try {
    const req = createMockReq({
      method: "PATCH",
      url: `/api/integration/appointments/${APPT_UUID}`,
      headers: API_KEY_HEADER,
      query: { id: APPT_UUID },
      body: { status: "cancelled", cancellation_reason: "Patient requested" },
    });
    const res = createMockRes();
    await appointmentByIdHandler(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().appointment.status, "cancelled");

    await new Promise((r) => setTimeout(r, 20));
    assert.equal(ctx.capturedWebhooks.length, 1);
    assert.equal(ctx.capturedWebhooks[0].body.event, "appointments.cancelled");
  } finally {
    ctx.restore();
  }
});

test("GET /api/integration/beds returns ward/status summary counts", async () => {
  const ctx = setupMockEnvAndFetch(() => ({
    body: [
      { id: "b1", ward_name: "ICU", status: "available" },
      { id: "b2", ward_name: "ICU", status: "occupied" },
      { id: "b3", ward_name: "Cardiology", status: "available" },
    ],
  }));

  try {
    const req = createMockReq({
      method: "GET",
      url: "/api/integration/beds",
      headers: API_KEY_HEADER,
    });
    const res = createMockRes();
    await bedsHandler(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().summary.total, 3);
    assert.equal(res.json().summary.available, 2);
    assert.equal(res.json().summary.occupied, 1);
  } finally {
    ctx.restore();
  }
});

test("POST /api/integration/webhooks/dispatch relays authorized events and tolerates webhook failure", async () => {
  const ctx = setupMockEnvAndFetch(() => ({ body: [] }));
  try {
    const req = createMockReq({
      method: "POST",
      url: "/api/integration/webhooks/dispatch",
      headers: API_KEY_HEADER,
      body: {
        event: "doctors.availability_updated",
        table: "doctors",
        record: { id: DOCTOR_UUID, availability: "on_leave" },
      },
    });
    const res = createMockRes();
    await webhookDispatchHandler(req, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.json().delivered, true);

    // Ensure dispatchCoveWebhook never throws even when network fails
    const failResult = await dispatchCoveWebhook(
      { event: "beds.updated", table: "beds", record: { id: "b1", status: "occupied" } },
      async () => {
        throw new Error("Simulated network outage");
      }
    );
    assert.equal(failResult.sent, false);
    assert.match(failResult.reason, /Simulated network outage/);
  } finally {
    ctx.restore();
  }
});
