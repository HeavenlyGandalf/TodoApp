import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { z } from 'zod';
import { errorMiddleware, notFoundMiddleware } from './error.middleware.js';
import { AppError } from '../errors/AppError.js';
import { ErrorCode } from '../errors/ErrorCode.js';
import { DatabaseUnavailableError } from '../errors/databaseError.js';

it.each([
  [new AppError(ErrorCode.INVALID_INPUT), 400, 'Invalid input'],
  [new AppError(ErrorCode.UNAUTHORIZED), 401, 'Unauthorized'],
  [new AppError(ErrorCode.NOT_FOUND), 404, 'Task not found'],
  [new AppError(ErrorCode.PAYLOAD_TOO_LARGE), 413, 'Payload too large'],
  [new AppError(ErrorCode.DATABASE_UNAVAILABLE), 503, 'Database unavailable'],
  [new DatabaseUnavailableError(), 503, 'Database unavailable'],
  [new Error('secret SQL password Bearer'), 500, 'Internal server error'],
  [new URIError('internal URI failure'), 500, 'Internal server error'],
  [Object.assign(new Error('SQL syntax'), { code: '42601' }), 500, 'Internal server error'],
  ['secret thrown string', 500, 'Internal server error'],
  [z.string().safeParse(4).error, 400, 'Invalid input'],
] as const)('maps errors to safe JSON: %s', async (error, status, message) => {
  const app = express();
  app.get('/', async () => {
    throw error;
  });
  app.use(errorMiddleware);
  const result = await request(app)
    .get('/')
    .expect(status)
    .expect('Content-Type', /application\/json/);
  expect(result.body).toEqual({ error: message });
});

it('handles parser errors without leaking request contents and returns API 404 JSON', async () => {
  const app = express();
  app.use(express.json({ limit: '16kb' }));
  app.post('/', (_req, res) => {
    res.json({ ok: true });
  });
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
  const malformed = await request(app).post('/').type('json').send('{"secret":').expect(400);
  expect(malformed.body).toEqual({ error: 'Invalid input' });
  const large = await request(app)
    .post('/')
    .send({ title: 'x'.repeat(17000) })
    .expect(413);
  expect(large.body).toEqual({ error: 'Payload too large' });
  expect((await request(app).get('/unknown').expect(404)).body).toEqual({
    error: 'Task not found',
  });
});

it('delegates after headersSent without attempting a second response', () => {
  const error = new Error('failure after streaming');
  const next = vi.fn();
  const response = { headersSent: true, status: vi.fn(), json: vi.fn() };
  errorMiddleware(error, {} as Request, response as unknown as Response, next as NextFunction);
  expect(next).toHaveBeenCalledWith(error);
  expect(response.status).not.toHaveBeenCalled();
  expect(response.json).not.toHaveBeenCalled();
});
