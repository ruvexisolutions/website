# RUVEXI P4.1 — Owner Provisioning Checklist

## Step 1: Supabase UAT Project (Owner Action Required)
1. Create a new non-production Supabase project in the Supabase Dashboard (never reuse `jpkxwdwjrgerdqxjxesw`).
2. Copy the new `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_JWT_SECRET`, and Postgres `DATABASE_URL`.
3. Configure Auth Site URL & Redirect URLs to `<UAT_NETLIFY_URL>/auth/callback`.

## Step 2: Railway UAT FastAPI Service (Owner Action Required)
1. Create a dedicated `uat` service in Railway from `ruvexisolutions/backend` (note: commit the local Alembic/staging changes and add `"environment"` + `"database_env"` fields to `/health` in `app/main.py` before deploying!).
2. Configure Railway UAT environment variables from `RUVEXI_P4_1_UAT_ENVIRONMENT_CONFIGURATION.md`.
3. Run `alembic upgrade head` against the UAT `DATABASE_URL`, apply RLS policies, and seed `uat_salon_alpha`, `uat_salon_beta`, and the 5 synthetic UAT identities.

## Step 3: Netlify UAT Website (Owner Action Required)
1. Create a UAT site or branch deploy for `ruvexisolutions/website` (`feature/premium-ui-ux-transformation`).
2. Set `NEXT_PUBLIC_APP_ENV=uat`, `NEXT_PUBLIC_API_URL`, `BACKEND_INTERNAL_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

## Step 4: GitHub `uat` Environment (Owner Action Required)
1. In `ruvexisolutions/website` -> Settings -> Environments -> create `uat`.
2. Add the variables & secrets expected by `.github/workflows/website-ci.yml`.
