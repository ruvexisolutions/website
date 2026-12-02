# RUVEXI P4.5 — Production Schema Audit

- **Audit Access Status:** **BLOCKED FOR LIVE OBJECT INTROSPECTION** — Read-only SQLAlchemy inspection against `backend/.env` failed with `psycopg2.OperationalError: FATAL: (ENOTFOUND) tenant/user postgres.jpkxwdwjrgerdqxjxesw not found`. No direct production PostgreSQL read-only credential is available in this workspace.
- **Confirmed Live Evidence (`GET https://api.ruvexisolutions.com/health`):**
  - `alembic_version` table is **absent** in production (`status: "uninitialized"`, `current_revision: null`).
- **Expected Backend Schema (`app/core/models.py` + `alembic/versions/0001`–`0006`):**
  - Baseline operational tables (`salons`, `users`, `customers`, `services`, `staff`, `inventory`, `appointments`, `invoices`, `follow_ups`, `feedbacks`, `invitations`, `payments`, `wallet_transactions`, `refunds`) plus AI tables (`ai_usage_records`, `ai_audit_logs`, `ai_receptionist_*`, `marketing_*`).
  - Live presence/absence of `0004` (`ai_receptionist_*`), `0005` (`marketing_*`), and `0006` (`salons` trial backfill) cannot be confirmed without read-only production `information_schema` access.
