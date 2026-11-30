import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import request from 'supertest';
import { Pool } from 'pg';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { bootstrap } from '../src/bootstrap.js';
import { runMigrations } from '../../scripts/database/runner.js';
import { assertTestDatabase } from './databaseTarget.js';

const url = process.env.DATABASE_URL_TEST;
if (url) assertTestDatabase(url, process.env.DATABASE_URL);

describe.skipIf(!url)('HTTP with isolated PostgreSQL', () => {
  const schema = `http_${randomUUID().replaceAll('-', '')}`;
  const scopedUrl = new URL(url ?? 'postgresql://localhost/todoapp_batch02_test');
  scopedUrl.searchParams.set('options', `-c search_path=${schema}`);
  const config = {
    NODE_ENV: 'test' as const,
    PORT: 3000,
    MOODLE_LOGIN: 'http-owner',
    MOODLE_FULL_NAME: 'Test Author',
    API_TOKEN: 'integration-only',
    DATABASE_URL: scopedUrl.toString(),
    DATABASE_SSL: false,
  };
  const { app, pool } = bootstrap(config, () => undefined);
  const auth = { Authorization: `Bearer ${config.API_TOKEN}` };
  beforeAll(async () => {
    await pool.query(`CREATE SCHEMA "${schema}"`);
    await runMigrations(pool, fileURLToPath(new URL('../migrations/', import.meta.url)));
  });
  afterAll(async () => {
    await pool.end();
  });

  it('TODO-041 public login and every protected route enforce exact HTTP contract', async () => {
    const login = await request(app)
      .get('/login/')
      .expect(200)
      .expect('Content-Type', /text\/plain/);
    expect(login.text).toBe(config.MOODLE_LOGIN);
    const id = randomUUID();
    for (const [method, path] of [
      ['get', '/api/author/'],
      ['get', '/api/tasks/?runId=manual'],
      ['post', '/api/tasks/'],
      ['get', `/api/tasks/${id}/`],
      ['patch', `/api/tasks/${id}/`],
      ['delete', `/api/tasks/${id}/`],
    ] as const) {
      for (const token of ['', 'Bearer wrong']) {
        const client = request(app);
        const response = await client[method](path)
          .set('Authorization', token)
          .expect(401)
          .expect('Content-Type', /application\/json/);
        expect(Object.keys(response.body)).toEqual(['error']);
      }
    }
    const author = await request(app)
      .get('/api/author/')
      .set(auth)
      .expect(200)
      .expect('Content-Type', /application\/json/);
    expect(author.body).toEqual({ login: config.MOODLE_LOGIN, fullName: config.MOODLE_FULL_NAME });
  });
  it('TODO-042 POST persists exact fields; list filters owner and run', async () => {
    const runId = randomUUID();
    const created = await request(app)
      .post('/api/tasks/')
      .set(auth)
      .send({ title: '  Unicode 😀  ', runId })
      .expect(201)
      .expect('Content-Type', /application\/json/);
    expect(created.body).toMatchObject({
      title: 'Unicode 😀',
      runId,
      ownerLogin: config.MOODLE_LOGIN,
      done: false,
    });
    expect(new Date(created.body.createdAt).toISOString()).toBe(created.body.createdAt);
    const row = (await pool.query('SELECT * FROM tasks WHERE id=$1', [created.body.id])).rows[0];
    expect(row.title).toBe('Unicode 😀');
    expect(row.done).toBe(false);
    await pool.query(
      'INSERT INTO tasks(id,owner_login,title,run_id) VALUES($1,$2,$3,$4),($5,$6,$3,$7)',
      [randomUUID(), 'other', 'foreign', runId, randomUUID(), config.MOODLE_LOGIN, randomUUID()]
    );
    expect(
      (await request(app).get(`/api/tasks/?runId=${runId}`).set(auth).expect(200)).body
    ).toEqual([created.body]);
    expect(
      (await request(app).get(`/api/tasks/?runId=${randomUUID()}`).set(auth).expect(200)).body
    ).toEqual([]);
    for (const body of [
      {},
      { title: '', runId },
      { title: 'x'.repeat(201), runId },
      { title: 'a', runId: '!' },
      { title: 1, runId },
      { title: 'a', runId, done: true },
    ]) {
      await request(app).post('/api/tasks/').set(auth).send(body).expect(400);
    }
    for (const query of ['', '?runId=!', '?runId=a&runId=b'])
      await request(app).get(`/api/tasks/${query}`).set(auth).expect(400);
    expect(
      (
        await pool.query('SELECT id FROM tasks WHERE owner_login=$1 AND run_id=$2', [
          config.MOODLE_LOGIN,
          runId,
        ])
      ).rowCount
    ).toBe(1);
  });
  it('TODO-043 GET/PATCH validate UUID and preserve immutable fields and false', async () => {
    const original = (
      await request(app)
        .post('/api/tasks/')
        .set(auth)
        .send({ title: 'initial', runId: randomUUID() })
        .expect(201)
    ).body;
    expect(
      (await request(app).get(`/api/tasks/${original.id}/`).set(auth).expect(200)).body
    ).toEqual(original);
    await request(app)
      .patch(`/api/tasks/${original.id}/`)
      .set(auth)
      .send({ done: true })
      .expect(200);
    const patched = await request(app)
      .patch(`/api/tasks/${original.id}/`)
      .set(auth)
      .send({ title: ' changed ', done: false })
      .expect(200);
    expect(patched.body).toEqual({ ...original, title: 'changed', done: false });
    const sql = (await pool.query('SELECT title,done FROM tasks WHERE id=$1', [original.id]))
      .rows[0];
    expect(sql).toEqual({ title: 'changed', done: false });
    for (const body of [
      {},
      { done: 'false' },
      { title: ' ' },
      { ownerLogin: 'foreign' },
      { done: false, id: original.id },
    ])
      await request(app).patch(`/api/tasks/${original.id}/`).set(auth).send(body).expect(400);
    for (const method of ['get', 'patch'] as const) {
      const client = request(app);
      await client[method]('/api/tasks/not-uuid/').set(auth).send({ done: false }).expect(400);
      await client[method](`/api/tasks/${randomUUID()}/`)
        .set(auth)
        .send({ done: false })
        .expect(404);
    }
    const foreign = bootstrap({ ...config, MOODLE_LOGIN: 'foreign' }, () => undefined);
    try {
      await request(foreign.app).get(`/api/tasks/${original.id}/`).set(auth).expect(404);
      await request(foreign.app)
        .patch(`/api/tasks/${original.id}/`)
        .set(auth)
        .send({ done: true })
        .expect(404);
    } finally {
      await foreign.pool.end();
    }
  });
  it('TODO-044 DELETE returns empty 204 then 404 and removes only its row', async () => {
    const create = async () =>
      (
        await request(app)
          .post('/api/tasks/')
          .set(auth)
          .send({ title: 'delete', runId: randomUUID() })
          .expect(201)
      ).body;
    const a = await create(),
      b = await create();
    const foreign = bootstrap({ ...config, MOODLE_LOGIN: 'foreign' }, () => undefined);
    try {
      await request(foreign.app).delete(`/api/tasks/${a.id}/`).set(auth).expect(404);
    } finally {
      await foreign.pool.end();
    }
    const deleted = await request(app).delete(`/api/tasks/${a.id}/`).set(auth).expect(204);
    expect(deleted.text).toBe('');
    expect(deleted.headers['content-type']).toBeUndefined();
    expect((await pool.query('SELECT id FROM tasks WHERE id=$1', [a.id])).rowCount).toBe(0);
    await request(app).delete(`/api/tasks/${a.id}/`).set(auth).expect(404);
    await request(app).get(`/api/tasks/${a.id}/`).set(auth).expect(404);
    await request(app).get(`/api/tasks/${b.id}/`).set(auth).expect(200);
    await request(app).delete('/api/tasks/bad/').set(auth).expect(400);
  });
  it('TODO-045 independent SQL INSERT/UPDATE/DELETE is immediately visible through HTTP', async () => {
    const external = new Pool({ connectionString: scopedUrl.toString() });
    const id = randomUUID(),
      runId = randomUUID();
    try {
      await external.query(
        'INSERT INTO tasks(id,owner_login,title,done,run_id) VALUES($1,$2,$3,$4,$5)',
        [id, config.MOODLE_LOGIN, 'external', true, runId]
      );
      expect(
        (await request(app).get(`/api/tasks/${id}/`).set(auth).expect(200)).body
      ).toMatchObject({ id, title: 'external', done: true });
      await external.query('UPDATE tasks SET title=$1,done=$2 WHERE id=$3', [
        'external update',
        false,
        id,
      ]);
      expect(
        (await request(app).get(`/api/tasks/?runId=${runId}`).set(auth).expect(200)).body
      ).toMatchObject([{ id, title: 'external update', done: false }]);
      await external.query('DELETE FROM tasks WHERE id=$1', [id]);
      await request(app).get(`/api/tasks/${id}/`).set(auth).expect(404);
      expect(
        (await request(app).get(`/api/tasks/?runId=${runId}`).set(auth).expect(200)).body
      ).toEqual([]);
    } finally {
      await external.end();
    }
  });
});
