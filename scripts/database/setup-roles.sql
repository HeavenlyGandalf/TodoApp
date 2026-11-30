-- Run ONCE as a role administrator in a dedicated TodoApp database.
-- No passwords in this script: configure SCRAM credentials separately.
-- Names are deliberately fixed; existing roles cause a transaction rollback.
BEGIN;
CREATE ROLE todo_migrator LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE todo_app LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS;
CREATE ROLE todo_reviewer LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS CONNECTION LIMIT 3;
-- Supabase grants role administration without SET by default. Enable only
-- explicit SET for the provisioning administrator; do not grant ADMIN back.
GRANT todo_migrator TO CURRENT_USER WITH SET TRUE, INHERIT FALSE;
CREATE SCHEMA todoapp AUTHORIZATION todo_migrator;
ALTER ROLE todo_migrator SET search_path TO todoapp, pg_catalog;
ALTER ROLE todo_app SET search_path TO todoapp, pg_catalog;
ALTER ROLE todo_reviewer SET search_path TO todoapp, pg_catalog;
-- PUBLIC database defaults are inherited by all roles: this is a dedicated
-- application database. Do not run this against a shared existing workload.
DO $$ BEGIN
  EXECUTE format('REVOKE CREATE, TEMPORARY ON DATABASE %I FROM PUBLIC', current_database());
  EXECUTE format('GRANT CONNECT ON DATABASE %I TO todo_migrator, todo_app, todo_reviewer', current_database());
END $$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
SET LOCAL ROLE todo_migrator;
REVOKE ALL ON SCHEMA todoapp FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA todoapp TO todo_app, todo_reviewer;
ALTER DEFAULT PRIVILEGES FOR ROLE todo_migrator IN SCHEMA todoapp REVOKE ALL ON TABLES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE todo_migrator IN SCHEMA todoapp REVOKE ALL ON SEQUENCES FROM PUBLIC, anon, authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE todo_migrator IN SCHEMA todoapp REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
RESET ROLE;
COMMIT;
