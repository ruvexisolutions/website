# RUVEXI Website — UI/UX & Architecture Audit

**Repository:** `ruvexisolutions/website` (`main` `0be3d4e640c19e22f830442683eac0e6a673b0a0`)
**Audit Date:** 2026-12-02

---

## 1. Existing Screen Inventory (`src/app/`)

- **Public & Marketing:** `/` (`landing-page.tsx`), `/book`, `/book/[salonSlug]`, `/[salonSlug]/book`, `/feedback`, `/support`, `/privacy`, `/terms`
- **Authentication & Onboarding:** `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/verify-email`, `/auth/callback`, `/join/[token]`
- **Authenticated Workspace (`DemoShell` / `DashboardShell`):** `/dashboard`, `/overview`, `/owner`, `/front-desk`, `/appointments`, `/calendar`, `/pos`, `/customers`, `/services`, `/staff`, `/inventory`, `/reports`, `/settings`, `/settings/whatsapp`, `/subscription`, `/whatsapp`
- **Platform Admin:** `/admin`

---

## 2. Findings & High-Priority Recommendations

| # | Area | Finding | Severity | Action |
|---|---|---|---|---|
| 1 | Metadata & Brand | `package.json` still uses `billcare-saas` and `BillCare Solution` | Medium | Rename to `ruvexi-website` / `RUVEXI Solutions` |
| 2 | Global CSS & Tailwind | `globals.css` mixes light-mode `:root`, blue/purple `.dark`, `.billcare-card`, and hardcoded `#151515`/`#27272A` | High | Unify onto Obsidian & Champagne tokens (`#09090B`, `#141418`, `#202026`, `#27272F`, `#2B2B32`, `#D6B875`, `#F5F1E8`) |
| 3 | Dashboard Shell | `demo-shell.tsx:121` hardcodes `"Flagship Studio - Bandra West"` fallback; manual `history.replaceState` without `popstate` sync | High | Replace with `salon.branch \|\| salon.city \|\| "Main Branch"`, add `popstate` listener & visible backend sync indicator |
| 4 | Tenant Cache Isolation | `ruvexi-context.tsx` stores `Ruvexi_customers`, `Ruvexi_invoices`, etc. in un-scoped `localStorage` keys | Critical | Scope all tenant collections by `salon_id` (`Ruvexi_${salonId}_*`) and clear on logout/account switch |
| 5 | Staff Create Form | `staff-view.tsx:92-93` prefills `specialties` (`"Balayage, Keratin Therapy"`) and `phone` (`"+91 98"`) | High | Clear unintended prefills to `""` |
| 6 | Landing Page Accuracy | `landing-page.tsx:192, 1014` claims offline PWA support without a service worker; ROI/WhatsApp demos need explicit simulation badges | High | Remove unverified PWA/offline claims and label simulated previews explicitly |
| 7 | Motion & A11y | Missing global `prefers-reduced-motion` guard and standardized focus-visible champagne ring | Medium | Add `prefers-reduced-motion` media rule and `focus-visible` `#D6B875` ring |
