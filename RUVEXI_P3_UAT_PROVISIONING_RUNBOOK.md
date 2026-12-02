# RUVEXI P3 — UAT Provisioning Runbook

## 1. Repository Work Already Completed
- `.env.uat.example` template added with non-production placeholders.
- Fail-closed UAT guards implemented in `src/lib/api-client.ts`, `src/lib/supabase/client.ts`, and `src/app/api/v1/[...path]/route.ts`.
- Controlled UAT API suite (`npm run test:uat` -> `tests/uat/run-uat.mjs`) and UAT browser suite (`npm run test:uat:browser` -> `tests/uat/uat_browser.py`) added.
- CI workflow added in `.github/workflows/website-ci.yml`.

## 2. Owner Dashboard Actions Required (Not Provisioned)
1. **Create Dedicated UAT Supabase Project (Supabase Dashboard):**
   - Create a separate non-production project (never reuse `jpkxwdwjrgerdqxjxesw`).
   - Apply the backend schema migrations and RLS policies to the UAT database.
   - Seed two isolated UAT salons (`uat_salon_alpha`, `uat_salon_beta`) and test users (Owner A, Owner B, Manager A, Receptionist A).
2. **Create Dedicated UAT FastAPI Service (Railway Dashboard):**
   - Deploy the FastAPI backend into an isolated `uat` service connected **only** to the UAT Supabase database URL & UAT service key.
   - Expose `/health` returning `{"environment": "uat", "database_env": "uat"}`.
   - Set WhatsApp/email/payment flags to sandbox/disabled so no real messages or charges occur.
3. **Create UAT Website Preview / Site (Netlify Dashboard):**
   - Deploy `feature/premium-ui-ux-transformation` to a dedicated UAT site/preview with:
     - `NEXT_PUBLIC_APP_ENV=uat`
     - `NEXT_PUBLIC_API_URL=https://<uat-railway-domain>/api/v1`
     - `BACKEND_INTERNAL_URL=https://<uat-railway-domain>`
     - `NEXT_PUBLIC_SUPABASE_URL=https://<uat-supabase-ref>.supabase.co`
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY=<uat-anon-key>`
4. **Configure GitHub `uat` Environment Secrets:**
   - Add `UAT_WEBSITE_URL`, `UAT_API_BASE_URL`, `UAT_SUPABASE_URL`, `UAT_SALON_A_ID`, `UAT_SALON_B_ID` as Environment Variables, and `UAT_SUPABASE_ANON_KEY`, `UAT_OWNER_EMAIL`, `UAT_OWNER_PASSWORD`, `UAT_OWNER_B_EMAIL`, `UAT_OWNER_B_PASSWORD`, `UAT_RECEPTIONIST_EMAIL`, `UAT_RECEPTIONIST_PASSWORD` as Environment Secrets.

## 3. Running & Teardown
- **Local UAT Run:** Copy `.env.uat.example` to `.env.uat.local`, export variables, then run `npm run test:uat` and `npm run test:uat:browser`.
- **Health Check:** `curl -sf https://<uat-railway-domain>/health` must return `environment: "uat"`.
- **Teardown:** `run-uat.mjs` deletes only `UAT_P3_*` IDs created during that run; pause/delete the Railway UAT service & UAT Supabase project when UAT concludes.
