# RUVEXI P4.1 — UAT Environment Configuration Contract

## 1. Website Environment Variables (Netlify UAT / `.env.uat.local`)
```env
RUVEXI_ENV=uat
NEXT_PUBLIC_APP_ENV=uat
UAT_WEBSITE_URL=<UAT_NETLIFY_URL>
NEXT_PUBLIC_API_URL=<UAT_FASTAPI_URL>/api/v1
BACKEND_INTERNAL_URL=<UAT_FASTAPI_URL>
NEXT_PUBLIC_SUPABASE_URL=<UAT_SUPABASE_URL>
NEXT_PUBLIC_SUPABASE_ANON_KEY=<UAT_PUBLIC_ANON_KEY>
```
- **Fail-Closed Verification:** `src/lib/api-client.ts`, `src/lib/supabase/client.ts`, and `src/app/api/v1/[...path]/route.ts` explicitly block production hosts (`api.ruvexisolutions.com`, `jpkxwdwjrgerdqxjxesw.supabase.co`) when `NEXT_PUBLIC_APP_ENV=uat`.

## 2. Backend Environment Variables (Railway UAT — derived from `backend/.env.staging.example`)
- Core: `ENVIRONMENT=uat`, `PORT=8000`, `ALLOWED_ORIGINS=<UAT_NETLIFY_URL>`
- Database/Auth (isolated UAT Supabase only): `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, `JWT_SECRET`, `WHATSAPP_ENCRYPTION_KEY`, `STYLE_STUDIO_SESSION_SECRET`
- External Integration Safeguards:
  - `AI_ENABLED=false`, `STYLE_STUDIO_ENABLED=false`, `ALLOW_UNSIGNED_WEBHOOKS=false`, `ALLOW_DEV_OTP=false`, `ALLOW_DEV_RESET_TOKEN=false`
  - **WhatsApp:** Leave `WHATSAPP_PHONE_NUMBER_ID` / `WHATSAPP_ACCESS_TOKEN` unset or use `EAAG_SANDBOX*` / `test_*` sandbox tokens (`whatsapp_service.py:_is_sandbox_token`).
  - **Email:** Omit production `RESEND_API_KEY` or use test sink; set `FRONTEND_URL=<UAT_NETLIFY_URL>`.
  - **Razorpay:** Omit live keys or use Razorpay Test Mode keys (`rzp_test_*`) only.

## 3. Synthetic UAT Fixtures
Seed only synthetic records for:
- Salons: `uat_salon_alpha`, `uat_salon_beta`
- Identities: `uat_owner_alpha`, `uat_manager_alpha`, `uat_receptionist_alpha`, `uat_owner_beta`, `uat_manager_beta` (passwords stored strictly in owner-managed `.env.uat.local` and GitHub `uat` Environment Secrets, never in source control).
