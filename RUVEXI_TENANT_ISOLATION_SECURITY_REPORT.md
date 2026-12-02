# RUVEXI Tenant Isolation & Security Verification Report

- **Scope:** Frontend state & browser storage isolation (`src/lib/ruvexi-context.tsx`, `src/lib/api-client.ts`, `src/components/demo-shell.tsx`)
- **Verification Evidence:** `tests/e2e/p2_verify.py` and `tests/e2e/p2-results.json`

## 1. Storage Architecture
- **Session Keys (Account-Scoped):** `Ruvexi_user`, `Ruvexi_token`, `Ruvexi_active_salon_id`
- **Tenant Cache Keys (Salon-Scoped):** `Ruvexi_${salonId}_${collection}` for `salon`, `customers`, `services`, `staff`, `inventory`, `appointments`, `invoices`, `followups`, `feedbacks`, `current_shift`.
- **Legacy Unscoped Keys:** `Ruvexi_salon`, `Ruvexi_customers`, `Ruvexi_services`, `Ruvexi_staff`, `Ruvexi_inventory`, `Ruvexi_appointments`, `Ruvexi_invoices`, `Ruvexi_followups`, `Ruvexi_feedbacks`, `Ruvexi_current_shift`, `Ruvexi_needs_onboarding`.

## 2. Legacy Migration / Purge Strategy
- Legacy unscoped keys cannot establish reliable tenant ownership and are **purged immediately** via `purgeLegacyUnscopedTenantCache()` on mount, tenant activation (`activateTenantSession`), and `logout()`. Unverified legacy records are never migrated into a salon namespace.

## 3. Verified Isolation Test Cases (`tests/e2e/p2-results.json`)
| Test Case | Result | Evidence |
|---|---|---|
| Legacy unscoped key purge | **PASS** | Pre-seeded `Ruvexi_customers`, `Ruvexi_invoices`, `Ruvexi_salon`, `Ruvexi_needs_onboarding` removed on mount and never rendered in Salon A |
| User A / Salon A scoped storage | **PASS** | `"Aarav Alpha"` persisted strictly under `Ruvexi_salon_alpha_customers`; `Ruvexi_customers` remained `null` |
| Logout reset | **PASS** | `Ruvexi_user`, `Ruvexi_token`, `Ruvexi_active_salon_id` cleared; protected routes redirect to `/login` |
| User B / Salon B isolation | **PASS** | `"Meera Beta"` rendered under `Ruvexi_salon_beta_customers`; `"Aarav Alpha"` absent from DOM and `Ruvexi_salon_beta_*` |
| Delayed Salon A response race guard | **PASS** | 1200ms delayed `salon_alpha` bootstrap returning `"Delayed Alpha Ghost"` did not overwrite `salon_beta` (`"Fresh Beta Client"`) |
| Offline scoped hydration & sync status | **PASS** | With `/bootstrap` aborted, Salon B hydrated `"Fresh Beta Client"` from `Ruvexi_salon_beta_customers` and displayed `Sync Error` (not `Synced`) |
| Malformed JSON resilience | **PASS** | Invalid JSON `"{broken_json"` in `Ruvexi_salon_beta_customers` fell back safely without page crash |

## 4. Known Limitations
- Multi-tenant database-level RLS / JWT cross-tenant API rejection tests against the live FastAPI + Supabase backend are **not** covered here because no isolated staging/UAT backend environment is provisioned.
