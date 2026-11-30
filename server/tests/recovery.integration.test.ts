import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { expect, it } from 'vitest';
import { bootstrap } from '../src/bootstrap.js';
import { runMigrations } from '../../scripts/database/runner.js';
import { assertTestDatabase } from './databaseTarget.js';

const url = process.env.DATABASE_URL_TEST;
const container = process.env.DATABASE_RECOVERY_CONTAINER;
if (!url || !container) {
  throw new Error('Recovery requires explicit DATABASE_URL_TEST and DATABASE_RECOVERY_CONTAINER');
}
assertTestDatabase(url, process.env.DATABASE_URL);
it('TODO-046 real database outage/recovery and app restart retain data', async () => {
  // Destructive lifecycle operations require an explicitly selected disposable container,
  // the expected database, an explicitly labelled anonymous test volume and exactly the URL's local port.
  const info = JSON.parse(execFileSync('docker', ['inspect', container!], { encoding: 'utf8' }))[0];
  expect(info.Name).toBe('/todoapp-b0506-test');
  expect(info.Config.Labels['todoapp.batch']).toBe('b0506-disposable');
  expect(info.Mounts.every((mount: { Type: string }) => mount.Type === 'volume')).toBe(true);
  expect(info.Config.Env).toContain('POSTGRES_DB=todoapp_batch02_test');
  expect(info.NetworkSettings.Ports['5432/tcp'][0]).toMatchObject({
    HostIp: '127.0.0.1',
    HostPort: new URL(url!).port,
  });
  const config = {
    NODE_ENV: 'test' as const,
    PORT: 3000,
    MOODLE_LOGIN: 'recovery-owner',
    MOODLE_FULL_NAME: 'Test',
    API_TOKEN: 'test-recovery-only',
    DATABASE_URL: url!,
    DATABASE_SSL: false,
  };
  let runtime = bootstrap(config, () => undefined);
  const auth = { Authorization: `Bearer ${config.API_TOKEN}` };
  const docker = (action: string) =>
    execFileSync('docker', [action, container!], { stdio: 'pipe' });
  try {
    await runMigrations(runtime.pool, fileURLToPath(new URL('../migrations/', import.meta.url)));
    const task = (
      await request(runtime.app)
        .post('/api/tasks/')
        .set(auth)
        .send({ title: 'survives', runId: randomUUID() })
        .expect(201)
    ).body;
    docker('stop');
    const failed = await request(runtime.app)
      .get(`/api/tasks/${task.id}/`)
      .set(auth)
      .expect(503)
      .expect('Content-Type', /application\/json/);
    expect(Object.keys(failed.body)).toEqual(['error']);
    expect(JSON.stringify(failed.body)).not.toContain('postgres');
    docker('start');
    await expect
      .poll(
        async () => {
          try {
            await runtime.pool.query('SELECT 1');
            return true;
          } catch {
            return false;
          }
        },
        { timeout: 20000, interval: 200 }
      )
      .toBe(true);
    expect(
      (await request(runtime.app).get(`/api/tasks/${task.id}/`).set(auth).expect(200)).body
    ).toEqual(task);
    await runtime.pool.end();
    runtime = bootstrap(config, () => undefined);
    expect(
      (await request(runtime.app).get(`/api/tasks/${task.id}/`).set(auth).expect(200)).body
    ).toEqual(task);
  } finally {
    docker('start');
    await runtime.pool.end();
  }
}, 60000);
