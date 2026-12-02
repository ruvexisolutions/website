# RUVEXI P4.5 — Alembic Reconciliation Report

## 1. Root Cause of `current_revision: null` & `expected_revision: 0003_s2_01_ai_foundation`
1. `backend/app/main.py:417` (`check_migration_status()`) returns `{"status": "uninitialized", "current_revision": None, "expected_revision": EXPECTED_ALEMBIC_HEAD}` whenever `alembic_version` does not exist.
2. Production `/health` still returns HTTP `200` (`"status": "healthy"`) because `check_migration_status()` is informational in the deployed pre-P4.2 code.
3. Production was bootstrapped via `Base.metadata.create_all()` / `ensure_schema_compatibility()` / SQL scripts before Alembic was introduced, leaving `alembic_version` absent.
4. **Code Discrepancy Found:** Even on `feature/p4-2-uat-backend-hardening`, `backend/app/main.py:402` still hardcodes `EXPECTED_ALEMBIC_HEAD = "0003_s2_01_ai_foundation"` instead of `"0006_prr02b_trial_backfill"` (`python -m alembic heads`).

## 2. Offline Alembic SQL Preview Note
- `python -m alembic upgrade head --sql` generated 888 lines up to `0002_s1_01_to_s1_04_integrity` before halting on offline SQLite `batch_alter_table` reflection for `users` (requires live PostgreSQL dialect or `--sql` against PostgreSQL target).

## 3. Recommended Reconciliation Strategy
- **Option C — Verified Baseline & Custom Reconciliation:** Do **not** blindly run `alembic stamp`. First run a read-only `information_schema` diff against production PostgreSQL to establish the exact highest matching revision (`0001`–`0006`), create/reconcile any missing columns/tables via idempotent migration, and only then stamp the verified revision and run `alembic upgrade head`.
