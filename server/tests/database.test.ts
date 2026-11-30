import { randomUUID } from 'node:crypto';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPool } from '../src/infrastructure/createPool.js';
import { PostgresTaskRepository } from '../src/tasks/task.repository.js';
import { runMigrations } from '../../scripts/database/runner.js';
import { assertTestDatabase } from './databaseTarget.js';
import type { Task } from '@todo/contracts';

const url = process.env.DATABASE_URL_TEST;
// Only an explicitly selected local, disposable test database may be mutated.
if (url) assertTestDatabase(url, process.env.DATABASE_URL);

describe.skipIf(!url)('isolated PostgreSQL batch 2', () => {
  const pool = createPool({ url: url ?? '', ssl: false });
  const repository = new PostgresTaskRepository(pool);
  const directory = fileURLToPath(new URL('../migrations/', import.meta.url));
  const task = (changes: Partial<Task> = {}): Task => ({
    id: randomUUID(),
    ownerLogin: 'owner',
    title: "Title ' $1",
    done: false,
    runId: 'batch02',
    createdAt: '2026-01-01T01:02:03.456Z',
    ...changes,
  });

  beforeAll(async () => {
    expect((await runMigrations(pool, directory)).applied).toHaveLength(1);
  });
  afterAll(async () => {
    await pool.end();
  });

  it('persists supplied server fields and repeats migration without changing data', async () => {
    const input = task();
    expect(await repository.create(input)).toEqual(input);
    const sql = await pool.query('SELECT title FROM tasks WHERE id = $1', [input.id]);
    expect(sql.rows[0].title).toBe(input.title);
    expect((await runMigrations(pool, directory)).applied).toEqual([]);
    expect(await repository.findById(input.ownerLogin, input.id)).toEqual(input);
  });

  it('filters owner/run and orders by timestamp then id', async () => {
    const runId = randomUUID();
    const first = task({ runId, id: '00000000-0000-0000-0000-000000000001' });
    const second = task({ runId, id: '00000000-0000-0000-0000-000000000002' });
    await repository.create(second);
    await repository.create(first);
    await repository.create(task({ runId, ownerLogin: 'other' }));
    await repository.create(task({ runId: 'other' }));
    expect(await repository.findAll('owner', runId)).toEqual([first, second]);
    expect(await repository.findAll('owner', randomUUID())).toEqual([]);
    expect(await repository.findById('other', first.id)).toBeNull();
    expect(await repository.findById('owner', randomUUID())).toBeNull();
  });

  it('patches title/done/both including false while preserving immutable fields', async () => {
    const input = await repository.create(task({ done: true }));
    expect(await repository.update('other', input.id, { title: 'foreign' })).toBeNull();
    expect(await repository.update('owner', input.id, { done: false })).toEqual({
      ...input,
      done: false,
    });
    expect(await repository.update('owner', input.id, { title: 'new' })).toEqual({
      ...input,
      title: 'new',
      done: false,
    });
    expect(await repository.update('owner', input.id, { title: 'both', done: true })).toEqual({
      ...input,
      title: 'both',
    });
    expect(await repository.update('owner', randomUUID(), { done: false })).toBeNull();
    await Promise.all([
      repository.update('owner', input.id, { title: 'concurrent' }),
      repository.update('owner', input.id, { done: false }),
    ]);
    expect(await repository.findById('owner', input.id)).toEqual({
      ...input,
      title: 'concurrent',
      done: false,
    });
  });

  it('deletes only the requested owner record and reports repeated/missing deletion', async () => {
    const input = await repository.create(task());
    const neighbour = await repository.create(task());
    expect(await repository.delete('other', input.id)).toBe(false);
    expect((await pool.query('SELECT id FROM tasks WHERE id = $1', [input.id])).rowCount).toBe(1);
    expect(await repository.delete('owner', input.id)).toBe(true);
    expect((await pool.query('SELECT id FROM tasks WHERE id = $1', [input.id])).rowCount).toBe(0);
    expect(await repository.delete('owner', input.id)).toBe(false);
    expect(await repository.delete('owner', randomUUID())).toBe(false);
    expect(await repository.findById('owner', neighbour.id)).toEqual(neighbour);
  });

  it('enforces title/run constraints and keeps the pool usable after failures', async () => {
    for (const changes of [
      { title: '' },
      { title: '   ' },
      { title: 'x'.repeat(201) },
      { runId: '' },
      { runId: '!' },
      { runId: 'x'.repeat(65) },
    ]) {
      await expect(repository.create(task(changes))).rejects.toThrow();
    }
    expect(
      (await repository.create(task({ title: 'я'.repeat(200), runId: 'x'.repeat(64) }))).title
    ).toHaveLength(200);
  });

  it('rolls back failed migration SQL and history then retries successfully', async () => {
    const temporary = await mkdtemp(resolve(tmpdir(), 'todoapp-migrations-'));
    try {
      const file = resolve(temporary, '999-test.sql');
      await writeFile(file, 'CREATE TABLE rollback_probe (id int); SELECT invalid_column;');
      await expect(runMigrations(pool, temporary)).rejects.toThrow();
      expect(
        (await pool.query("SELECT to_regclass('rollback_probe') AS name")).rows[0].name
      ).toBeNull();
      expect(
        (
          await pool.query(
            "SELECT count(*)::int AS count FROM applied_migrations WHERE migration_name = '999-test.sql'"
          )
        ).rows[0].count
      ).toBe(0);
      await writeFile(file, 'CREATE TABLE rollback_probe (id int);');
      const results = await Promise.all([
        runMigrations(pool, temporary),
        runMigrations(pool, temporary),
      ]);
      expect(results.flatMap((result) => result.applied)).toEqual(['999-test.sql']);
    } finally {
      await rm(temporary, { recursive: true, force: true });
    }
  });
});
