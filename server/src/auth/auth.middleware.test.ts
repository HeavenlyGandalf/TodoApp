import { createServer, request, type Server } from 'node:http';
import { once } from 'node:events';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createAuthMiddleware } from './auth.middleware.js';

// HTTP harness for this middleware only. Production Express routing/app and
// its JSON parser belong to TODO-035/038, outside this batch.
describe('auth middleware before body parser on mounted /api', () => {
  const auth = createAuthMiddleware('test-only-token');
  const parsed = vi.fn();
  let server: Server;
  let base: string;

  beforeAll(async () => {
    server = createServer((req, res) => {
      res.setHeader('Connection', 'close');
      if (req.url === '/login/') {
        res.end('public-login');
        return;
      }
      auth(req, res, () => {
        parsed();
        let body = '';
        req.on('data', (chunk: Buffer) => {
          body += chunk.toString();
        });
        req.on('end', () => {
          res.setHeader('Content-Type', 'application/json');
          try {
            if (body) JSON.parse(body);
            res.end(JSON.stringify({ ok: true }));
          } catch {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Invalid JSON' }));
          }
        });
      });
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No test HTTP port');
    base = `http://127.0.0.1:${address.port}`;
  });
  afterAll(async () => {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  });

  it.each(['/api', '/api/', '/api/author/', '/api/tasks/', '/api/unknown/deep'])(
    'rejects %s before parsing invalid JSON',
    async (path) => {
      parsed.mockClear();
      const response = await fetch(base + path, {
        method: 'POST',
        body: '{',
        headers: { authorization: 'Bearer wrong', 'content-type': 'application/json' },
      });
      expect(response.status).toBe(401);
      expect(response.headers.get('content-type')).toMatch(/^application\/json/);
      expect(await response.json()).toEqual({ error: 'Unauthorized' });
      expect(parsed).not.toHaveBeenCalled();
    }
  );
  it('rejects missing token and permits public route in the harness', async () => {
    expect((await fetch(base + '/api/tasks/')).status).toBe(401);
    const publicResponse = await fetch(base + '/login/');
    expect(publicResponse.status).toBe(200);
    expect(await publicResponse.text()).toBe('public-login');
  });
  it('continues once for valid token and lets subsequent parsing reject bad JSON', async () => {
    parsed.mockClear();
    const good = await fetch(base + '/api/tasks/', {
      headers: { authorization: 'Bearer test-only-token' },
    });
    expect(good.status).toBe(200);
    expect(await good.json()).toEqual({ ok: true });
    expect(parsed).toHaveBeenCalledTimes(1);
    const badBody = await fetch(base + '/api/tasks/', {
      method: 'POST',
      body: '{',
      headers: { authorization: 'Bearer test-only-token' },
    });
    expect(badBody.status).toBe(400);
    expect(await badBody.json()).toEqual({ error: 'Invalid JSON' });
  });
});

it('rejects duplicate Authorization headers even when Node keeps the valid first value', async () => {
  const auth = createAuthMiddleware('test-only-token');
  const server = createServer((req, res) =>
    auth(req, res, () => {
      res.end('unexpected');
    })
  );
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('No test HTTP port');
    const status = await new Promise<number | undefined>((resolve, reject) => {
      const req = request(
        {
          hostname: '127.0.0.1',
          port: address.port,
          path: '/api/',
          headers: [
            'Host',
            '127.0.0.1',
            'Authorization',
            'Bearer test-only-token',
            'Authorization',
            'Bearer wrong',
            'Connection',
            'close',
          ],
        },
        (res) => {
          res.resume();
          res.on('end', () => resolve(res.statusCode));
        }
      );
      req.on('error', reject);
      req.end();
    });
    expect(status).toBe(401);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve()))
    );
  }
});
