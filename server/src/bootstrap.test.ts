import request from 'supertest';
import { expect, it, vi } from 'vitest';
import type { EnvConfig } from './config/env.js';

const state = vi.hoisted(() => ({
  pool: {
    query: vi.fn().mockResolvedValue({ rows: [], rowCount: 0 }),
    end: vi.fn().mockResolvedValue(undefined),
  },
}));
vi.mock('./infrastructure/createPool.js', () => ({ createPool: vi.fn(() => state.pool) }));
import { createPool } from './infrastructure/createPool.js';
import { bootstrap } from './bootstrap.js';

it('wires one pool, repository, owner/config identity, auth and logger without connecting or listening', async () => {
  const config: EnvConfig = {
    NODE_ENV: 'test',
    PORT: 3000,
    DATABASE_URL: 'postgresql://placeholder@localhost/disposable_test',
    DATABASE_SSL: false,
    MOODLE_LOGIN: 'configured-owner',
    MOODLE_FULL_NAME: 'Configured Name',
    API_TOKEN: 'test-token',
  };
  const write = vi.fn();
  const { app, pool } = bootstrap(config, write);
  expect(createPool).toHaveBeenCalledTimes(1);
  expect(createPool).toHaveBeenCalledWith({ url: config.DATABASE_URL, ssl: false });
  expect(pool).toBe(state.pool);
  expect(state.pool.query).not.toHaveBeenCalled();
  await request(app).get('/api/author/').expect(401);
  expect(
    (await request(app).get('/api/author/').set('Authorization', 'Bearer test-token').expect(200))
      .body
  ).toEqual({ login: 'configured-owner', fullName: 'Configured Name' });
  expect(
    (
      await request(app)
        .get('/api/tasks/?runId=manual')
        .set('Authorization', 'Bearer test-token')
        .expect(200)
    ).body
  ).toEqual([]);
  expect(state.pool.query).toHaveBeenCalledWith(expect.stringContaining('WHERE owner_login = $1'), [
    'configured-owner',
    'manual',
  ]);
  expect(write).toHaveBeenCalledTimes(3);
  expect(JSON.stringify(write.mock.calls)).not.toContain('test-token');
});
