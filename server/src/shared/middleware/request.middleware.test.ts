import express from 'express';
import request from 'supertest';
import { expect, it, vi } from 'vitest';
import { createRequestLogger, securityHeaders } from './request.middleware.js';

it('logs only safe metadata and generates its own unique request IDs', async () => {
  const write = vi.fn();
  const app = express();
  app.disable('x-powered-by');
  app.use(createRequestLogger(write), securityHeaders, express.json());
  app.use((_req, res) => {
    res.status(401).json({ error: 'Unauthorized' });
  });
  const result = await request(app)
    .post('/api/tasks/secret-path/?token=secret-query')
    .set('Authorization', 'Bearer secret-header')
    .set('X-Request-Id', 'secret-id')
    .send({ password: 'secret-body' });
  const second = await request(app).get('/unexpected-secret-path');
  expect(write).toHaveBeenCalledTimes(2);
  expect(write.mock.calls[0][0]).toEqual({
    requestId: result.headers['x-request-id'],
    method: 'POST',
    path: '/api/tasks/:id/',
    status: 401,
  });
  expect(write.mock.calls[1][0].path).toBe('/unknown');
  expect(result.headers['x-request-id']).toMatch(/^[0-9a-f-]{36}$/);
  expect(second.headers['x-request-id']).not.toBe(result.headers['x-request-id']);
  expect(JSON.stringify(write.mock.calls)).not.toContain('secret');
  expect(result.headers['x-content-type-options']).toBe('nosniff');
  expect(result.headers['x-frame-options']).toBe('DENY');
  expect(result.headers['referrer-policy']).toBe('no-referrer');
  expect(result.headers['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(result.headers['cache-control']).toBe('no-store');
  expect(result.headers['x-powered-by']).toBeUndefined();
});

it.each(['/login/?token=secret', '/api/author/?token=secret', '/api/tasks/?runId=secret'])(
  'keeps known route shape only: %s',
  async (path) => {
    const write = vi.fn();
    const app = express();
    app.use(createRequestLogger(write));
    app.use((_req, res) => {
      res.end();
    });
    await request(app).get(path);
    expect(write.mock.calls[0][0].path).toBe(path.split('?')[0]);
    expect(JSON.stringify(write.mock.calls)).not.toContain('secret');
  }
);
