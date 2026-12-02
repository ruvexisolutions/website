# RUVEXI P4.3 — Railway UAT Provisioning Report

- **UAT Service Status:** **BLOCKED** (`railway` CLI `NOT_INSTALLED`, `RAILWAY_TOKEN=UNSET`, `NEXT_PUBLIC_API_URL=UNSET`)
- **Backend Branch & Commit Ready on Remote:** `feature/p4-2-uat-backend-hardening` at `8e2401916e197e3ee6c5d65f1cc3765df1105db9` (note: pre-existing local uncommitted AI/Alembic files in `backend/` were preserved outside the commit).
- **Environment Variables Required (by Category):**
  - Environment & DB Identity: `RUVEXI_ENV=uat`, `UAT_EXPECTED_SUPABASE_REF`, `DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`
  - Auth & CORS: `JWT_SECRET`, `WHATSAPP_ENCRYPTION_KEY`, `STYLE_STUDIO_SESSION_SECRET`, `ALLOWED_ORIGINS`
  - Integration Kill Switches: `UAT_ALLOW_WHATSAPP_LIVE=false`, `UAT_ALLOW_EMAIL_LIVE=false`, `UAT_ALLOW_WORKER_DELIVERY=false`, `RAZORPAY_LIVE_MODE=false`
- **Health & Readiness Results:** Live cloud `/health` and `/ready` not reachable (tested locally in P4.2 with `12 passed`).
- **Worker Safety:** `WhatsAppScheduler.run_once()` verified in P4.2 unit tests to return `uat_disabled: 1` in UAT.
