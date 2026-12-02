# RUVEXI P4.5 — P2 Website & P4.2 Backend API Compatibility Report

| Endpoint / Surface | Production Backend (`0003` Pre-P4.2) | P4.2 Backend (`feature/p4-2-uat-backend-hardening`) | P2 Website Expectation | Compatibility |
|---|---|---|---|---|
| `GET /health` | Returns `status`, `service`, `version`, `migration_status` (`expected: 0003`) | Adds `environment`, `database_env`, `database_identity_verified`, `database_connected` (200/503) | Not consumed by website UI; used by UAT/ops gates | **Compatible** (update `EXPECTED_ALEMBIC_HEAD` to `0006`!) |
| `GET /ready` | `404` | Returns `200`/`503` readiness JSON | Used by readiness probes | **New additive endpoint** |
| `GET /api/v1/bootstrap` | Returns salon + collections | Same contract + `RUVEXI_ENV` isolation | `RuvexiApi.getBootstrap({ signal })` | **Backward compatible** |
| `GET /api/v1/register/current` | Returns `{ hasOpenShift, shift }` | Same contract | `RuvexiApi.getCurrentShift({ signal })` | **Backward compatible** |
| `POST /api/v1/auth/login` | Returns `{ token, user, salon }` | Same contract + `JWT_SECRET` required in UAT/prod | Calls `activateTenantSession` + `hydrateFromBackend` | **Backward compatible** |
