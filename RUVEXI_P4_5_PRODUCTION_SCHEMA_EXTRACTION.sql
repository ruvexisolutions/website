-- =============================================================================
-- RUVEXI — Read-Only Production Schema Extraction (Queries 1–15)
-- Execute in Supabase Dashboard -> SQL Editor on the production project.
-- Safety: Strictly read-only SELECT queries; zero data or schema mutations.
-- =============================================================================

-- QUERY 1 — Database identity
SELECT
    current_database() AS database_name,
    current_user AS executing_role,
    current_setting('server_version') AS postgres_version,
    current_setting('search_path') AS search_path,
    NOW() AT TIME ZONE 'UTC' AS inspection_time_utc;

-- QUERY 2 — All database schemas
SELECT schema_name
FROM information_schema.schemata
ORDER BY schema_name;

-- QUERY 3 — Complete table and view inventory
SELECT
    n.nspname AS schema_name,
    c.relname AS object_name,
    CASE c.relkind
        WHEN 'r' THEN 'TABLE'
        WHEN 'p' THEN 'PARTITIONED TABLE'
        WHEN 'v' THEN 'VIEW'
        WHEN 'm' THEN 'MATERIALIZED VIEW'
        WHEN 'f' THEN 'FOREIGN TABLE'
        WHEN 'S' THEN 'SEQUENCE'
        ELSE c.relkind::text
    END AS object_type,
    c.reltuples::bigint AS estimated_row_count,
    c.relrowsecurity AS rls_enabled,
    c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
  AND n.nspname NOT LIKE 'pg_toast%'
  AND c.relkind IN ('r', 'p', 'v', 'm', 'f', 'S')
ORDER BY n.nspname, c.relname;

-- QUERY 4 — Complete column definitions
SELECT
    table_schema,
    table_name,
    ordinal_position,
    column_name,
    data_type,
    udt_schema,
    udt_name,
    is_nullable,
    column_default,
    is_identity,
    identity_generation,
    is_generated
FROM information_schema.columns
WHERE table_schema NOT IN ('pg_catalog', 'information_schema')
  AND table_schema NOT LIKE 'pg_toast%'
ORDER BY table_schema, table_name, ordinal_position;

-- QUERY 5 — Primary keys, foreign keys and constraints
SELECT
    n.nspname AS schema_name,
    t.relname AS table_name,
    con.conname AS constraint_name,
    CASE con.contype
        WHEN 'p' THEN 'PRIMARY KEY'
        WHEN 'f' THEN 'FOREIGN KEY'
        WHEN 'u' THEN 'UNIQUE'
        WHEN 'c' THEN 'CHECK'
        WHEN 'x' THEN 'EXCLUSION'
        ELSE con.contype::text
    END AS constraint_type,
    pg_get_constraintdef(con.oid, true) AS definition
FROM pg_constraint con
JOIN pg_class t ON t.oid = con.conrelid
JOIN pg_namespace n ON n.oid = t.relnamespace
WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
  AND n.nspname NOT LIKE 'pg_toast%'
ORDER BY n.nspname, t.relname, con.conname;

-- QUERY 6 — Index inventory
SELECT
    schemaname AS schema_name,
    tablename AS table_name,
    indexname,
    indexdef
FROM pg_indexes
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
  AND schemaname NOT LIKE 'pg_toast%'
ORDER BY schemaname, tablename, indexname;

-- QUERY 7 — Row Level Security status
SELECT
    n.nspname AS schema_name,
    c.relname AS table_name,
    c.relrowsecurity AS rls_enabled,
    c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE c.relkind IN ('r', 'p')
  AND n.nspname NOT IN ('pg_catalog', 'information_schema')
  AND n.nspname NOT LIKE 'pg_toast%'
ORDER BY n.nspname, c.relname;

-- QUERY 8 — Existing RLS policies
SELECT
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd AS operation,
    qual AS using_expression,
    with_check AS check_expression
FROM pg_policies
ORDER BY schemaname, tablename, policyname;

-- QUERY 9 — Triggers
SELECT
    n.nspname AS schema_name,
    t.relname AS table_name,
    tr.tgname AS trigger_name,
    pg_get_triggerdef(tr.oid, true) AS trigger_definition,
    p.proname AS trigger_function
FROM pg_trigger tr
JOIN pg_class t ON t.oid = tr.tgrelid
JOIN pg_namespace n ON n.oid = t.relnamespace
JOIN pg_proc p ON p.oid = tr.tgfoid
WHERE NOT tr.tgisinternal
  AND n.nspname NOT IN ('pg_catalog', 'information_schema')
  AND n.nspname NOT LIKE 'pg_toast%'
ORDER BY n.nspname, t.relname, tr.tgname;

-- QUERY 10 — Functions and procedures
SELECT
    n.nspname AS schema_name,
    p.proname AS routine_name,
    l.lanname AS language,
    pg_get_function_identity_arguments(p.oid) AS arguments,
    p.prokind AS routine_type,
    p.prosecdef AS security_definer,
    p.provolatile AS volatility
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
JOIN pg_language l ON l.oid = p.prolang
WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
  AND n.nspname NOT LIKE 'pg_toast%'
ORDER BY n.nspname, p.proname;

-- QUERY 11 — Views
SELECT
    schemaname AS schema_name,
    viewname,
    viewowner AS owner
FROM pg_views
WHERE schemaname NOT IN ('pg_catalog', 'information_schema')
  AND schemaname NOT LIKE 'pg_toast%'
ORDER BY schemaname, viewname;

-- QUERY 12 — Custom PostgreSQL types and enums
SELECT
    n.nspname AS schema_name,
    t.typname AS type_name,
    t.typtype AS type_category,
    CASE
        WHEN t.typtype = 'e' THEN (
            SELECT string_agg(e.enumlabel, ', ' ORDER BY e.enumsortorder)
            FROM pg_enum e
            WHERE e.enumtypid = t.oid
        )
        ELSE NULL
    END AS enum_values
FROM pg_type t
JOIN pg_namespace n ON n.oid = t.typnamespace
WHERE n.nspname NOT IN ('pg_catalog', 'information_schema')
  AND n.nspname NOT LIKE 'pg_toast%'
  AND t.typtype IN ('e', 'd', 'c')
ORDER BY n.nspname, t.typname;

-- QUERY 13 — Database extensions
SELECT
    extname AS extension_name,
    extversion AS installed_version,
    n.nspname AS extension_schema
FROM pg_extension e
JOIN pg_namespace n ON n.oid = e.extnamespace
ORDER BY extname;

-- QUERY 14 — Migration tracking table existence
SELECT
    to_regclass('public.alembic_version') AS alembic_version_table,
    to_regclass('public.system_migrations') AS system_migrations_table;

-- QUERY 15 — Database role and RLS bypass properties
SELECT
    rolname,
    rolsuper,
    rolcreatedb,
    rolcreaterole,
    rolreplication,
    rolbypassrls
FROM pg_roles
WHERE rolname = current_user;
