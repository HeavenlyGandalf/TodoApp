-- Run after the canonical tasks migration, as todo_migrator (table owner).
BEGIN;
REVOKE ALL ON todoapp.tasks FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON todoapp.tasks TO todo_app, todo_reviewer;
ALTER TABLE todoapp.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY todo_app_crud ON todoapp.tasks FOR ALL TO todo_app USING (true) WITH CHECK (true);
CREATE POLICY todo_reviewer_crud ON todoapp.tasks FOR ALL TO todo_reviewer USING (true) WITH CHECK (true);
-- Policies cover the dedicated study table. HTTP owner/runId scoping remains
-- in TaskRepository; reviewer deliberately sees the same entire study table.
COMMIT;
