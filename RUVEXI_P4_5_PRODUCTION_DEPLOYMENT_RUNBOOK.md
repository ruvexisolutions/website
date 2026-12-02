# RUVEXI P4.5 — Production Deployment Runbook (Awaiting Owner Approval)

> **DO NOT EXECUTE** without explicit owner approval, verified production backup/PITR, and read-only production `information_schema` reconciliation.

1. **Pre-Release Fixes Required:**
   - Update `EXPECTED_ALEMBIC_HEAD` in `backend/app/main.py:402` from `"0003_s2_01_ai_foundation"` to `"0006_prr02b_trial_backfill"`.
   - Run read-only `information_schema` diff on production Supabase to establish exact schema state vs `0001`–`0006`.
   - Verify Supabase automated backup / PITR snapshot before touching schema.
2. **Stage 1 — Database Reconciliation (Maintenance Window):**
   - Apply any missing schema objects via reviewed reconciliation SQL, initialize/stamp verified `alembic_version`, and run `alembic upgrade head` -> `0006_prr02b_trial_backfill`.
   - Review and apply production-safe RLS policies after verifying DB role (`usesuper`/`usebypassrls`).
3. **Stage 2 — Backend Release (`feature/p4-2-uat-backend-hardening`):**
   - Set `RUVEXI_ENV=production`, verify `JWT_SECRET` & Railway env vars, deploy backend, and verify `GET /health` & `GET /ready` return `200` with `migration_status.status == "current"`.
4. **Stage 3 — Website Release (`feature/premium-ui-ux-transformation`):**
   - Deploy website to Netlify production and run read-only post-deploy smoke checks (`/`, `/login`, authenticated owner/receptionist read checks).
