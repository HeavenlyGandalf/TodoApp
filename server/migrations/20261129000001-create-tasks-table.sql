-- Create tasks table
CREATE TABLE IF NOT EXISTS tasks (
    id UUID PRIMARY KEY,
    owner_login VARCHAR(255) NOT NULL,
    title VARCHAR(200) NOT NULL,
    done BOOLEAN NOT NULL DEFAULT FALSE,
    run_id VARCHAR(64) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT tasks_title_check
        CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
    CONSTRAINT tasks_run_id_check
        CHECK (run_id ~ '^[A-Za-z0-9_-]{1,64}$')
);

-- Create index for owner_login and run_id filtering
CREATE INDEX IF NOT EXISTS idx_tasks_owner_run ON tasks (owner_login, run_id);