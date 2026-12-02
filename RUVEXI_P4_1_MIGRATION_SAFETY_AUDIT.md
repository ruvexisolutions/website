# RUVEXI P4.1 — Alembic Migration Safety Audit

- **Source Inspected:** `c:\Users\Sunil\OneDrive\Desktop\RUVEXI\backend\alembic\versions\`
- **Chain:** Linear single-head chain (`0001_baseline_schema` -> `0006_prr02b_trial_backfill`)

## Revision-by-Revision Audit
| Revision | `down_revision` | Operations & Clean-DB Safety | Destructive / Prod Assumptions |
|---|---|---|---|
| `0001_baseline_schema` | `None` | Creates baseline SQLAlchemy `Base.metadata.sorted_tables` (excluding `_S1_MODIFIED_TABLES`), then creates `users`, `invitations`, `invoices`, `payments` | Safe on clean empty DB; no prod data assumed |
| `0002_s1_01_to_s1_04_integrity` | `0001_baseline_schema` | Creates `wallet_transactions`, `refunds`; adds integrity columns/unique constraints (`uq_payments_salon_ref`, `uq_invoices_salon_idempotency`) | `downgrade()` drops those tables/columns; `upgrade()` is clean-DB safe |
| `0003_s2_01_ai_foundation` | `0002_s1_01_to_s1_04_integrity` | Creates `ai_usage_records`, `ai_audit_logs` | `downgrade()` drops both tables; `upgrade()` clean-DB safe |
| `0004_s2_07_ai_receptionist` | `0003_s2_01_ai_foundation` | Creates 4 `ai_receptionist_*` tables | `downgrade()` drops all 4; `upgrade()` clean-DB safe |
| `0005_s2_08_ai_marketing` | `0004_s2_07_ai_receptionist` | Creates 5 `marketing_campaign*` / `marketing_consent_records` tables | `downgrade()` drops all 5; `upgrade()` clean-DB safe |
| `0006_prr02b_trial_backfill` | `0005_s2_08_ai_marketing` | Runs idempotent `UPDATE salons` backfill for trial dates/status | Zero rows affected on clean empty UAT DB; safe |

## Key Findings
1. **Clean UAT DB Compatibility:** Running `alembic upgrade head` on a fresh UAT PostgreSQL database is **SAFE** without importing any production data.
2. **RLS Policies Gap:** `alembic/versions/` contains **0** `ROW LEVEL SECURITY` / `CREATE POLICY` statements; Supabase RLS policies must be applied separately via `COMPLETE_SUPABASE_ALL_IN_ONE.sql` or audited SQL scripts after `alembic upgrade head`.
3. **Backend `/health` Gap:** `backend/app/main.py:536-543` returns `status`, `service`, `version`, and `migration_status`, but does **not** currently expose `environment` or `database_env` markers required by the P3/P4 `run-uat.mjs` environment identity gate.
