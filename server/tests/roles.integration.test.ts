import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { runMigrations } from '../../scripts/database/runner.js';
const target = process.env.DATABASE_ROLES_TEST_URL;
if (target) {
  const parsed = new URL(target);
  if (
    !['localhost', '127.0.0.1'].includes(parsed.hostname) ||
    parsed.pathname !== '/todoapp_roles_test'
  ) {
    throw new Error('Role tests require a fresh disposable local todoapp_roles_test database');
  }
}
describe.skipIf(!target)('isolated database roles', () => {
  const admin = new Pool({ connectionString: target ?? '', connectionTimeoutMillis: 3000 });
  const pools: Pool[] = [];
  const rolePool = (role: string) => {
    const url = new URL(target ?? 'postgresql://localhost/todoapp_roles_test');
    url.username = role;
    url.password = 'local-role-test-fixture';
    const pool = new Pool({ connectionString: url.toString(), max: 1 });
    pools.push(pool);
    return pool;
  };
  beforeAll(async () => {
    await admin.query(
      'CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE fixture_provisioner LOGIN CREATEROLE'
    );
    await admin.query('ALTER DATABASE todoapp_roles_test OWNER TO fixture_provisioner');
    await admin.query('SET ROLE fixture_provisioner');
    await admin.query(
      await readFile(
        fileURLToPath(new URL('../../scripts/database/setup-roles.sql', import.meta.url)),
        'utf8'
      )
    );
    await admin.query(
      "ALTER ROLE todo_migrator PASSWORD 'local-role-test-fixture'; ALTER ROLE todo_app PASSWORD 'local-role-test-fixture'; ALTER ROLE todo_reviewer PASSWORD 'local-role-test-fixture'"
    );
    await admin.query('RESET ROLE');
    const migrator = rolePool('todo_migrator');
    await runMigrations(migrator, fileURLToPath(new URL('../migrations/', import.meta.url)));
    await migrator.query(
      await readFile(
        fileURLToPath(new URL('../../scripts/database/grant-task-access.sql', import.meta.url)),
        'utf8'
      )
    );
    expect(
      (await runMigrations(migrator, fileURLToPath(new URL('../migrations/', import.meta.url))))
        .applied
    ).toEqual([]);
  });
  afterAll(async () => {
    await Promise.all([...pools, admin].map((pool) => pool.end()));
  });
  it.each(['todo_app', 'todo_reviewer'])(
    '%s logs in, resolves tasks and performs CRUD but cannot perform DDL or read history',
    async (role) => {
      const pool = rolePool(role);
      expect((await pool.query('SELECT current_user')).rows[0].current_user).toBe(role);
      const id = randomUUID();
      await pool.query(
        'INSERT INTO tasks (id, owner_login, title, run_id) VALUES ($1, $2, $3, $4)',
        [id, 'fixture-owner', 'Role fixture', 'role-test']
      );
      expect((await pool.query('SELECT title FROM tasks WHERE id=$1', [id])).rows[0].title).toBe(
        'Role fixture'
      );
      await pool.query('UPDATE tasks SET done=$2 WHERE id=$1', [id, true]);
      await pool.query('UPDATE tasks SET done=$2 WHERE id=$1', [id, false]);
      expect((await pool.query('SELECT done FROM tasks WHERE id=$1', [id])).rows[0].done).toBe(
        false
      );
      expect((await pool.query('DELETE FROM tasks WHERE id=$1', [id])).rowCount).toBe(1);
      for (const sql of [
        'CREATE TABLE todoapp.forbidden (id integer)',
        'ALTER TABLE todoapp.tasks ADD COLUMN forbidden integer',
        'DROP TABLE todoapp.tasks',
        'TRUNCATE todoapp.tasks',
        'CREATE SCHEMA forbidden',
        'CREATE TEMP TABLE forbidden (id integer)',
        'SELECT * FROM todoapp.applied_migrations',
        'SET ROLE todo_migrator',
      ]) {
        await expect(pool.query(sql)).rejects.toMatchObject({ code: '42501' });
      }
    }
  );
  it('does not expose application objects to anon/authenticated and keeps migrator ownership', async () => {
    const result = await admin.query(
      "SELECT tablename, tableowner, rowsecurity FROM pg_tables WHERE schemaname='todoapp' ORDER BY tablename"
    );
    expect(result.rows).toEqual([
      { tablename: 'applied_migrations', tableowner: 'todo_migrator', rowsecurity: false },
      { tablename: 'tasks', tableowner: 'todo_migrator', rowsecurity: true },
    ]);
    for (const role of ['anon', 'authenticated']) {
      const rights = await admin.query(
        "SELECT has_schema_privilege($1, 'todoapp', 'USAGE') AS usage, has_table_privilege($1, 'todoapp.tasks', 'SELECT') AS read",
        [role]
      );
      expect(rights.rows[0]).toEqual({ usage: false, read: false });
    }
  });
});
