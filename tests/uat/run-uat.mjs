/**
 * RUVEXI Controlled UAT Execution Gate & Backend Integration Suite
 *
 * Safety invariants:
 * - Fails closed unless RUVEXI_ENV === "uat" and NEXT_PUBLIC_APP_ENV === "uat".
 * - Refuses known production API and Supabase hosts.
 * - Verifies backend /health environment marker before creating any test data.
 * - Prefixes all created records with UAT_P3_ and cleans up only records owned by this run.
 * - Redacts tokens/passwords from all console and JSON outputs.
 */

import fs from "node:fs";
import path from "node:path";

const PROD_API_MARKERS = ["api.ruvexisolutions.com"];
const PROD_SUPABASE_MARKERS = ["jpkxwdwjrgerdqxjxesw.supabase.co"];
const PROD_WEBSITE_MARKERS = ["https://ruvexisolutions.com", "https://www.ruvexisolutions.com", "https://app.ruvexisolutions.com"];

const RESULTS_PATH = path.resolve(process.cwd(), "tests/uat/uat-results.json");
const RUN_TAG = `UAT_P3_${Date.now()}`;

function redact(value) {
  if (!value) return "";
  return "[REDACTED]";
}

function writeResults(payload) {
  fs.mkdirSync(path.dirname(RESULTS_PATH), { recursive: true });
  fs.writeFileSync(RESULTS_PATH, JSON.stringify(payload, null, 2) + "\n", "utf8");
}

function failBlocked(reason, details = {}) {
  const result = {
    status: "BLOCKED — UAT ENVIRONMENT NOT CONFIGURED",
    timestamp: new Date().toISOString(),
    reason,
    details,
    tests: [],
  };
  writeResults(result);
  console.error(`\n[UAT GATE BLOCKED] ${reason}`);
  if (Object.keys(details).length > 0) {
    console.error("Details:", JSON.stringify(details, null, 2));
  }
  process.exit(1);
}

function assertNotProduction(label, urlValue, markers) {
  const lower = String(urlValue || "").toLowerCase();
  for (const m of markers) {
    if (lower.includes(m)) {
      failBlocked(`Refusing production marker '${m}' in ${label}`, { label, value: urlValue });
    }
  }
}

async function apiFetch(baseUrl, endpoint, { method = "GET", token = "", body = undefined, timeoutMs = 10000 } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    const text = await res.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = { raw: text };
    }
    return { ok: res.ok, status: res.status, json };
  } finally {
    clearTimeout(timer);
  }
}

async function main() {
  const ruvexiEnv = (process.env.RUVEXI_ENV || "").trim().toLowerCase();
  const appEnv = (process.env.NEXT_PUBLIC_APP_ENV || "").trim().toLowerCase();
  if (ruvexiEnv !== "uat" || appEnv !== "uat") {
    failBlocked("Explicit UAT mode required: set RUVEXI_ENV=uat and NEXT_PUBLIC_APP_ENV=uat.", {
      RUVEXI_ENV: ruvexiEnv || "(unset)",
      NEXT_PUBLIC_APP_ENV: appEnv || "(unset)",
    });
  }

  const requiredVars = [
    "UAT_WEBSITE_URL",
    "NEXT_PUBLIC_API_URL",
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "UAT_OWNER_EMAIL",
    "UAT_OWNER_PASSWORD",
    "UAT_SALON_A_ID",
    "UAT_SALON_B_ID",
  ];
  const missing = requiredVars.filter((k) => !String(process.env[k] || "").trim());
  if (missing.length > 0) {
    failBlocked("Missing required UAT environment variables.", { missing });
  }

  const websiteUrl = process.env.UAT_WEBSITE_URL.trim().replace(/\/+$/, "");
  const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL.trim().replace(/\/+$/, "");
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL.trim().replace(/\/+$/, "");
  const salonAId = process.env.UAT_SALON_A_ID.trim();
  const salonBId = process.env.UAT_SALON_B_ID.trim();

  assertNotProduction("UAT_WEBSITE_URL", websiteUrl, PROD_WEBSITE_MARKERS);
  assertNotProduction("NEXT_PUBLIC_API_URL", apiBaseUrl, PROD_API_MARKERS);
  assertNotProduction("NEXT_PUBLIC_SUPABASE_URL", supabaseUrl, PROD_SUPABASE_MARKERS);

  if (salonAId === salonBId) {
    failBlocked("UAT_SALON_A_ID and UAT_SALON_B_ID must be distinct for tenant isolation tests.");
  }

  // Verify backend health & explicit non-production environment marker before any test mutation
  const apiRoot = apiBaseUrl.replace(/\/api\/v1$/, "");
  let health;
  try {
    health = await apiFetch(apiRoot, "/health");
  } catch (err) {
    failBlocked("Unable to reach UAT backend /health endpoint.", { error: err?.message || String(err) });
  }
  if (!health.ok) {
    failBlocked("UAT backend /health returned non-200 status.", { status: health.status });
  }

  const backendEnv = String(health.json?.environment || health.json?.env || "").toLowerCase();
  const backendDbEnv = String(health.json?.database_env || health.json?.db_env || backendEnv).toLowerCase();
  if (backendEnv !== "uat" || backendDbEnv === "production" || backendDbEnv === "prod") {
    failBlocked("Backend environment marker is not confirmed as isolated 'uat'.", {
      backendEnv: backendEnv || "(missing)",
      backendDbEnv: backendDbEnv || "(missing)",
    });
  }

  const tests = [];
  const createdCustomerIds = [];
  const createdAppointmentIds = [];
  let ownerToken = "";

  const record = (category, name, passed, detail = "") => {
    tests.push({ category, name, passed, detail });
    if (!passed) console.error(`[FAIL] [${category}] ${name}: ${detail}`);
    else console.log(`[PASS] [${category}] ${name}`);
  };

  try {
    // A. Authentication
    const loginRes = await apiFetch(apiBaseUrl, "/auth/login", {
      method: "POST",
      body: {
        email: process.env.UAT_OWNER_EMAIL,
        password: process.env.UAT_OWNER_PASSWORD,
      },
    });
    ownerToken = loginRes.json?.token || loginRes.json?.access_token || "";
    record("A. Authentication", "Owner login returns JWT", loginRes.ok && Boolean(ownerToken), `status=${loginRes.status} token=${redact(ownerToken)}`);

    const unauthRes = await apiFetch(apiBaseUrl, "/bootstrap");
    record("A. Authentication", "Unauthenticated /bootstrap rejected", !unauthRes.ok && (unauthRes.status === 401 || unauthRes.status === 403), `status=${unauthRes.status}`);

    const badJwtRes = await apiFetch(apiBaseUrl, "/bootstrap", { token: "invalid.jwt.token" });
    record("A. Authentication", "Invalid token rejected", !badJwtRes.ok && (badJwtRes.status === 401 || badJwtRes.status === 403), `status=${badJwtRes.status}`);

    // B. Tenant isolation (if Owner B configured)
    if (process.env.UAT_OWNER_B_EMAIL && process.env.UAT_OWNER_B_PASSWORD) {
      const loginB = await apiFetch(apiBaseUrl, "/auth/login", {
        method: "POST",
        body: { email: process.env.UAT_OWNER_B_EMAIL, password: process.env.UAT_OWNER_B_PASSWORD },
      });
      const tokenB = loginB.json?.token || loginB.json?.access_token || "";
      const bootB = await apiFetch(apiBaseUrl, "/bootstrap", { token: tokenB });
      const bootBText = JSON.stringify(bootB.json || {});
      record("B. Tenant isolation", "Salon B bootstrap excludes Salon A ID", bootB.ok && !bootBText.includes(salonAId), `status=${bootB.status}`);
    }

    // C. Core salon operations (UAT_P3_ prefixed)
    const custRes = await apiFetch(apiBaseUrl, "/customers", {
      method: "POST",
      token: ownerToken,
      body: {
        name: `${RUN_TAG}_Client`,
        phone: "+919999900001",
        email: `${RUN_TAG.toLowerCase()}@example.test`,
        notes: "Automated UAT test record",
      },
    });
    const createdCustId = custRes.json?.id || custRes.json?.customer?.id;
    if (createdCustId) createdCustomerIds.push(createdCustId);
    record("C. Core salon operations", "Create UAT_P3_ customer", custRes.ok && Boolean(createdCustId), `status=${custRes.status}`);

    const listCustRes = await apiFetch(apiBaseUrl, "/customers", { token: ownerToken });
    record("C. Core salon operations", "Fetch customers", listCustRes.ok, `status=${listCustRes.status}`);

    // D. Role authorization (Receptionist if configured)
    if (process.env.UAT_RECEPTIONIST_EMAIL && process.env.UAT_RECEPTIONIST_PASSWORD) {
      const recLogin = await apiFetch(apiBaseUrl, "/auth/login", {
        method: "POST",
        body: { email: process.env.UAT_RECEPTIONIST_EMAIL, password: process.env.UAT_RECEPTIONIST_PASSWORD },
      });
      const recToken = recLogin.json?.token || recLogin.json?.access_token || "";
      const recSettingsRes = await apiFetch(apiBaseUrl, "/salon", {
        method: "PATCH",
        token: recToken,
        body: { name: "Unauthorized Update Attempt" },
      });
      record("D. Role authorization", "Receptionist restricted salon update rejected", !recSettingsRes.ok && (recSettingsRes.status === 401 || recSettingsRes.status === 403), `status=${recSettingsRes.status}`);
    }

    // E. Failure handling
    const missingFieldsRes = await apiFetch(apiBaseUrl, "/customers", {
      method: "POST",
      token: ownerToken,
      body: {},
    });
    record("E. Failure handling", "Missing required fields rejected", !missingFieldsRes.ok && missingFieldsRes.status >= 400, `status=${missingFieldsRes.status}`);
  } finally {
    // Cleanup ONLY records created by this test run
    for (const id of createdAppointmentIds) {
      await apiFetch(apiBaseUrl, `/appointments/${id}`, { method: "DELETE", token: ownerToken }).catch(() => {});
    }
    for (const id of createdCustomerIds) {
      await apiFetch(apiBaseUrl, `/customers/${id}`, { method: "DELETE", token: ownerToken }).catch(() => {});
    }
  }

  const failedCount = tests.filter((t) => !t.passed).length;
  writeResults({
    status: failedCount === 0 ? "PASSED" : "FAILED",
    timestamp: new Date().toISOString(),
    runTag: RUN_TAG,
    websiteUrl,
    apiBaseUrl,
    total: tests.length,
    passed: tests.length - failedCount,
    failed: failedCount,
    tests,
  });

  if (failedCount > 0) process.exit(1);
}

main().catch((err) => {
  failBlocked("Unexpected UAT runner error", { error: err?.message || String(err) });
});
