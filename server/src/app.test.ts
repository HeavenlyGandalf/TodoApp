import express from 'express';
import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';
import { createApp } from './app.js';
import { AuthorService } from './author/author.service.js';
import { AuthorController } from './author/author.controller.js';
import { TaskController } from './tasks/task.controller.js';
import { createAuthMiddleware } from './auth/auth.middleware.js';
import { AppError } from './shared/errors/AppError.js';
import { ErrorCode } from './shared/errors/ErrorCode.js';
import { DatabaseUnavailableError } from './shared/errors/databaseError.js';

const task = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  ownerLogin: 'configured',
  title: 'Task',
  done: false,
  runId: 'manual',
  createdAt: '2026-11-30T00:00:00.000Z',
};
const service = {
  create: vi.fn().mockResolvedValue(task),
  list: vi.fn().mockResolvedValue([]),
  get: vi.fn().mockResolvedValue(task),
  update: vi.fn().mockResolvedValue(task),
  delete: vi.fn().mockResolvedValue(undefined),
};
const write = vi.fn();
const app = createApp({
  authorController: new AuthorController(
    new AuthorService({ login: 'configured', fullName: 'Configured Name' })
  ),
  taskController: new TaskController(service),
  authMiddleware: createAuthMiddleware('test-only-token'),
  writeRequestLog: write,
});
const token = 'Bearer test-only-token';
beforeEach(() => vi.clearAllMocks());

it('factory does not listen or connect to persistence', () => {
  const listen = vi.spyOn(express.application, 'listen');
  try {
    createApp({
      authorController: new AuthorController(new AuthorService({ login: 'l', fullName: 'n' })),
      taskController: new TaskController(service),
      authMiddleware: createAuthMiddleware('token'),
      writeRequestLog: write,
    });
    expect(listen).not.toHaveBeenCalled();
  } finally {
    listen.mockRestore();
  }
});

it('serves public login, protects author and prevents body identity injection', async () => {
  expect(
    (
      await request(app)
        .get('/login/')
        .expect(200)
        .expect('Content-Type', /text\/plain/)
    ).text
  ).toBe('configured');
  await request(app).get('/api/author/').expect(401);
  const author = await request(app)
    .get('/api/author/')
    .set('Authorization', token)
    .expect(200)
    .expect('Content-Type', /application\/json/);
  expect(author.body).toEqual({ login: 'configured', fullName: 'Configured Name' });
  expect(author.headers['cache-control']).toBe('no-store');
  expect(author.headers['x-powered-by']).toBeUndefined();
});

it('authenticates before parsing malformed or oversized JSON, including unknown API paths', async () => {
  for (const path of ['/api/tasks/', '/api/unknown/']) {
    const unauthorized = await request(app).post(path).type('json').send('{bad').expect(401);
    expect(unauthorized.body).toEqual({ error: 'Unauthorized' });
    await request(app)
      .post(path)
      .send({ title: 'x'.repeat(17000) })
      .expect(401);
  }
  await request(app)
    .post('/api/tasks/')
    .set('Authorization', token)
    .type('json')
    .send('{bad')
    .expect(400);
  await request(app)
    .post('/api/tasks/')
    .set('Authorization', token)
    .send({ title: 'x'.repeat(17000) })
    .expect(413);
  expect(service.create).not.toHaveBeenCalled();
});

it('routes all CRUD methods through validation and returns exact success bodies', async () => {
  expect(
    (
      await request(app)
        .post('/api/tasks/')
        .set('Authorization', token)
        .send({ title: ' Task ', runId: 'manual' })
        .expect(201)
    ).body
  ).toEqual(task);
  expect(service.create).toHaveBeenCalledWith({ title: 'Task', runId: 'manual' });
  expect(
    (await request(app).get('/api/tasks/?runId=manual').set('Authorization', token).expect(200))
      .body
  ).toEqual([]);
  expect(
    (await request(app).get(`/api/tasks/${task.id}/`).set('Authorization', token).expect(200)).body
  ).toEqual(task);
  await request(app)
    .patch(`/api/tasks/${task.id}/`)
    .set('Authorization', token)
    .send({ done: false })
    .expect(200);
  expect(service.update).toHaveBeenCalledWith(task.id, { done: false });
  const result = await request(app)
    .delete(`/api/tasks/${task.id}/`)
    .set('Authorization', token)
    .expect(204);
  expect(result.text).toBe('');
  expect(result.headers['content-type']).toBeUndefined();
});

it('returns safe JSON for API/global 404 and invalid inputs', async () => {
  for (const path of ['/api/unknown/', '/unknown', '/login/extra']) {
    const result = await request(app)
      .get(path)
      .set('Authorization', token)
      .expect(404)
      .expect('Content-Type', /application\/json/);
    expect(result.body).toEqual({ error: 'Task not found' });
  }
  for (const path of ['/api/tasks/', '/api/tasks/?runId=a&runId=b', '/api/tasks/not-uuid/']) {
    expect((await request(app).get(path).set('Authorization', token).expect(400)).body).toEqual({
      error: 'Invalid input',
    });
  }
  await request(app)
    .patch(`/api/tasks/${task.id}/`)
    .set('Authorization', token)
    .send({})
    .expect(400);
  await request(app)
    .post('/api/tasks/')
    .set('Authorization', token)
    .send({ title: 'x', runId: 'manual', ownerLogin: 'foreign' })
    .expect(400);
  expect(service.create).not.toHaveBeenCalled();
});

it.each(['get', 'patch', 'delete'] as const)(
  'returns 400 for malformed encoded IDs on %s without calling the service',
  async (method) => {
    for (const id of ['%ZZ', '%E0%A4%A']) {
      const result = await request(app)[method](`/api/tasks/${id}/`)
        .set('Authorization', token)
        .expect(400)
        .expect('Content-Type', /application\/json/);
      expect(result.body).toEqual({ error: 'Invalid input' });
    }
    expect(service.get).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
    expect(service.delete).not.toHaveBeenCalled();
    await request(app).get('/api/tasks/%ZZ/').expect(401);
  }
);

it.each([
  [new AppError(ErrorCode.NOT_FOUND), 404, 'Task not found'],
  [new DatabaseUnavailableError(), 503, 'Database unavailable'],
  [new Error('secret SQL token database URL'), 500, 'Internal server error'],
] as const)(
  'forwards rejected controller Promise to central error middleware: %s',
  async (error, status, message) => {
    service.get.mockRejectedValueOnce(error);
    const result = await request(app)
      .get(`/api/tasks/${task.id}/`)
      .set('Authorization', token)
      .expect(status);
    expect(result.body).toEqual({ error: message });
    expect(JSON.stringify(write.mock.calls)).not.toContain('secret');
  }
);
