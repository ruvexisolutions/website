# RUVEXI P4.4 — RBAC UAT Report

- **Gate Status:** **BLOCKED — UAT ENVIRONMENT IDENTITY NOT VERIFIED**
- **Live UAT Tests:** `0` passed / `11` role-capability areas blocked (Owner, Manager, Receptionist against live UAT FastAPI + Supabase).
- **Mocked Tests (P2):** Receptionist UI sidebar restriction & `/settings` guard verified in `tests/e2e/p2_verify.py`.
- **Local Tests (P4.2):** Receptionist `PUT /api/v1/salon` -> `403` verified in `backend/tests/test_p4_2_uat_hardening.py` + `test_auth_and_roles.py`.
- **Failed Tests:** `0`
