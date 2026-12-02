# RUVEXI P4.5 — Production Deployment Inventory

## Website (`ruvexisolutions/website`)
- **Deployed Production (`https://ruvexisolutions.com`):** `main` (`0be3d4e640c19e22f830442683eac0e6a673b0a0`)
- **Proposed Release Candidate (`feature/premium-ui-ux-transformation`):** `813a960f61dd3a958efb787b9324ae59f14fd6b8` (adds P2 tenant-scoped `localStorage` isolation, sync accuracy, auth-hydration guard, UI primitives, ESLint/CI, P3/P4 UAT gates & reports).

## Backend (`ruvexisolutions/backend`)
- **Deployed Production (`https://api.ruvexisolutions.com`):** Pre-P4.2 commit (`/health` reports `expected_revision: "0003_s2_01_ai_foundation"`, `current_revision: null`, `status: "uninitialized"`; `/ready` returns `404`).
- **Proposed Release Candidate (`feature/p4-2-uat-backend-hardening`):** `8e2401916e197e3ee6c5d65f1cc3765df1105db9` (adds centralized `app/core/config.py`, `verify_database_identity()`, `validate_startup_config()`, `/health` & `/ready` enhancements, WhatsApp/Email/Razorpay/Scheduler kill switches, `scripts/uat_rls_policies.sql`, `scripts/uat_seed.py`, `scripts/uat_cleanup.py`, and P4.2 tests).
- **Local Working Tree Note:** `backend/` still has pre-existing uncommitted `.env.staging.example`, AI, and test files outside `feature/p4-2-uat-backend-hardening`.
