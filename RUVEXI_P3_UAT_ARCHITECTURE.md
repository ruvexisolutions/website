# RUVEXI P3 — Isolated UAT Architecture

## 1. Environment Separation Diagram
```
  [Production — UNTOUCHED]                   [Isolated UAT — SEPARATE]
  Netlify Prod Website                      Netlify UAT Preview / UAT Site
        |                                         | (NEXT_PUBLIC_APP_ENV=uat)
        v                                         v
  Railway Prod FastAPI                      Railway UAT FastAPI Service
  (api.ruvexisolutions.com)                 (uat-api.<domain> / /health env=uat)
        |                                         |
        v                                         v
  Prod Supabase Project                     Dedicated UAT Supabase Project
  (jpkxwdwjrgerdqxjxesw)                    (separate ref, separate DB & Auth)
```

## 2. Fail-Closed Isolation Boundaries
- **Website API Client** (`src/lib/api-client.ts`): When `NEXT_PUBLIC_APP_ENV === "uat"`, `API_BASE_URL` never falls back to `https://api.ruvexisolutions.com/api/v1` and throws `UAT_CONFIG_ERROR` if missing or pointing to `api.ruvexisolutions.com`.
- **Website API Proxy** (`src/app/api/v1/[...path]/route.ts`): When `NEXT_PUBLIC_APP_ENV === "uat"` or `RUVEXI_ENV === "uat"`, never falls back to `https://api.ruvexisolutions.com`; returns HTTP `500` `UAT_CONFIG_ERROR` if unconfigured or targeting production.
- **Supabase Browser Client** (`src/lib/supabase/client.ts`): When `NEXT_PUBLIC_APP_ENV === "uat"`, never falls back to `https://jpkxwdwjrgerdqxjxesw.supabase.co` and `isSupabaseConfigured()` returns `false` if missing or pointing to production.
- **Controlled UAT Gate** (`tests/uat/run-uat.mjs` & `tests/uat/uat_browser.py`): Requires `RUVEXI_ENV=uat`, `NEXT_PUBLIC_APP_ENV=uat`, explicit UAT URLs/credentials, rejects production hostnames, and verifies `/health` returns `environment === "uat"` before creating any `UAT_P3_` test records.

## 3. Authentication & Test Communications
- Dedicated UAT Supabase Auth project with test-only identities (`UAT_OWNER_EMAIL`, `UAT_OWNER_B_EMAIL`, `UAT_RECEPTIONIST_EMAIL`, `UAT_MANAGER_EMAIL`).
- External message dispatch (`UAT_WHATSAPP_MODE=sandbox_sink`, `UAT_EMAIL_MODE=test_sink`, `UAT_PAYMENT_MODE=disabled`) must remain disabled or routed to test sinks in UAT.
- Every created test record is prefixed with `UAT_P3_` and deleted in `finally` using only IDs created during that run.
