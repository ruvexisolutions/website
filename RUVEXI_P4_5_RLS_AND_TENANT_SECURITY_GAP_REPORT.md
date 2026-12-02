# RUVEXI P4.5 — RLS & Tenant Security Gap Report

- **UAT RLS Script Reviewed:** `backend/scripts/uat_rls_policies.sql` (idempotent, zero `USING (true)` policies, no `FORCE ROW LEVEL SECURITY` so FastAPI `postgres`/service-role connections continue working).
- **Live Production RLS Status:** **UNVERIFIED (READ-ONLY DB ACCESS UNAVAILABLE)** — `pg_tables.rowsecurity`, `pg_policies`, and live DB role attributes (`usesuper`, `usebypassrls`) could not be queried due to `ENOTFOUND` on the local pooler DSN.
- **Application-Layer Enforcement:** FastAPI enforces tenant isolation in `app/api/v1/router.py` (`get_current_user_and_salon`), verified in P4.2 local tests (`47` tests passing). Direct Supabase client table access (if any) remains exposed without verified RLS policies until production RLS is audited and applied.
