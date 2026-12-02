# RUVEXI Route, Navigation & RBAC QA Report

- **Verification Tool:** Playwright against production `next start` (`http://127.0.0.1:3000`)
- **Total Routes Discovered & Tested:** **31** (14 public + 17 authenticated/admin)
- **Uncaught `pageerror` Count:** **0**

## 1. Public & Auth Routes (14/14 PASS — HTTP 200)
`/`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`, `/join/demo-invite-token`, `/book`, `/book/demo-salon`, `/demo-salon/book`, `/feedback`, `/support`, `/privacy`, `/terms`

## 2. Authenticated Dashboard & Admin Routes (17/17 PASS — HTTP 200)
`/admin`, `/dashboard`, `/overview`, `/owner`, `/front-desk`, `/appointments`, `/calendar`, `/pos`, `/customers`, `/staff`, `/services`, `/inventory`, `/reports`, `/settings`, `/settings/whatsapp`, `/subscription`, `/whatsapp`

- **Unauthenticated Auth Guard:** Direct visit to `/overview` without session redirects cleanly to `/login`.

## 3. Browser History & Mobile Drawer Checks
- Sidebar navigation `Overview` -> `Customer CRM` (`/customers`) -> `Staff & Schedules` (`/staff`) -> browser `Back` x2 (`/customers` -> `/overview`) -> browser `Forward` x1 (`/customers`): **PASS**
- Direct `/pos` navigation + hard browser reload (`page.reload()`): **PASS**
- Mobile (`390x844`) drawer open -> select `Stock & Products` -> drawer closes and navigates to `/inventory`: **PASS**

## 4. RBAC Checks (Owner vs Receptionist)
- Logged in as `SALON_RECEPTIONIST` (`reception@alpha.in`):
  - Restricted sidebar entries (`Settings`, `Reports`) are hidden from navigation (`receptionistRestrictedSidebarHidden: true`).
  - Direct navigation to `/settings` blocks access to `Salon Settings` and renders the Receptionist default workspace (`receptionistSettingsBlocked: true`).
