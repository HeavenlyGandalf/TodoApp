import express from 'express';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { TaskController } from './task.controller.js';
import { createTaskRouter } from './task.routes.js';

it.each(['', '/'])(
  'registers every task method and preserves controller context (suffix %j)',
  async (slash) => {
    const task = {
      id: '123e4567-e89b-42d3-a456-426614174000',
      ownerLogin: 'owner',
      title: 'x',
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
    const app = express();
    app.use(express.json());
    app.use('/api/tasks', createTaskRouter(new TaskController(service)));
    const collection = `/api/tasks${slash}`;
    const item = `/api/tasks/${task.id}${slash}`;
    expect(
      (await request(app).post(collection).send({ title: 'x', runId: 'manual' }).expect(201)).body
    ).toEqual(task);
    expect((await request(app).get(`${collection}?runId=manual`).expect(200)).body).toEqual([]);
    expect((await request(app).get(item).expect(200)).body).toEqual(task);
    await request(app).patch(item).send({ done: false }).expect(200);
    expect(service.update).toHaveBeenCalledWith(task.id, { done: false });
    const deleted = await request(app).delete(item).expect(204);
    expect(deleted.text).toBe('');
    expect(deleted.headers['content-type']).toBeUndefined();
    await request(app).put(item).expect(404);
    await request(app).get('/api/tasks/extra/path').expect(404);
  }
);
