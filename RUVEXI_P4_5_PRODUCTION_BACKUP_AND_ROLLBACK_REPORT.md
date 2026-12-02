# RUVEXI P4.5 — Production Backup & Rollback Report

- **Backup & PITR Status:** **UNVERIFIED** — Supabase dashboard/API backup & PITR retention settings are not accessible from this workspace; restore capability cannot be assumed without a verified restore drill in an isolated environment.
- **Rollback Plan & Limitations:**
  - **Website (Netlify):** Instant rollback to `main` (`0be3d4e640c19e22f830442683eac0e6a673b0a0`) via Netlify deploy history.
  - **Backend (Railway):** Code rollback to prior Railway deployment image is fast, **but does not reverse database migrations**.
  - **Migrations:** `0002`–`0005` `downgrade()` functions drop tables/columns destructively; production recovery from a failed schema migration requires a forward-fix migration or PITR/backup restore (which risks losing post-backup customer activity).
