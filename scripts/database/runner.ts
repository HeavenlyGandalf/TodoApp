import { Pool } from 'pg';
import type { PoolClient } from 'pg';
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { resolve } from 'node:path';

export const MIGRATIONS_DIR = fileURLToPath(
  new URL('../../../server/migrations/', import.meta.url)
);

export async function ensureAppliedMigrationsTable(client: Pool | PoolClient): Promise<void> {
  await client.query(`CREATE TABLE IF NOT EXISTS applied_migrations (
    id SERIAL PRIMARY KEY,
    migration_name VARCHAR(255) NOT NULL UNIQUE,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`);
}

export async function runMigrations(
  pool: Pool,
  directory = MIGRATIONS_DIR
): Promise<{
  applied: string[];
  skipped: string[];
}> {
  const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Serialize runners before creating or reading migration history.
    await client.query('SELECT pg_advisory_xact_lock(824611290)');
    await ensureAppliedMigrationsTable(client);
    const history = await client.query<{ migration_name: string }>(
      'SELECT migration_name FROM applied_migrations ORDER BY migration_name'
    );
    const known = new Set(history.rows.map((row) => row.migration_name));
    const applied: string[] = [];
    for (const file of files) {
      if (known.has(file)) continue;
      await client.query(await readFile(resolve(directory, file), 'utf8'));
      await client.query('INSERT INTO applied_migrations (migration_name) VALUES ($1)', [file]);
      applied.push(file);
    }
    await client.query('COMMIT');
    return { applied, skipped: files.filter((file) => known.has(file)) };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

export async function migrateFromEnvironment(): Promise<void> {
  const url = process.env.DATABASE_URL;
  const ssl = process.env.DATABASE_SSL;
  if (!url || (ssl !== 'true' && ssl !== 'false')) {
    throw new Error('DATABASE_URL and DATABASE_SSL (true/false) are required');
  }
  const pool = new Pool({
    connectionString: url,
    ssl: ssl === 'true',
    connectionTimeoutMillis: 5000,
  });
  try {
    const result = await runMigrations(pool);
    console.log(`Migrations applied: ${result.applied.length}; skipped: ${result.skipped.length}`);
  } finally {
    await pool.end();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  migrateFromEnvironment().catch(() => {
    console.error('Migration failed. Check database configuration and migration SQL.');
    process.exitCode = 1;
  });
}
