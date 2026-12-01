import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createApp } from './app.js';
import { AuthorController } from './author/author.controller.js';
import { AuthorService } from './author/author.service.js';
import { TaskController } from './tasks/task.controller.js';
import { createAuthMiddleware } from './auth/auth.middleware.js';
let directory: string;
beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'todo-static-'));
  await mkdir(path.join(directory, 'assets'));
  await writeFile(path.join(directory, 'index.html'), '<!doctype html><title>Todo</title>');
  await writeFile(path.join(directory, 'assets', 'main.js'), 'console.log("fixture")');
});
afterAll(async () => {
  await rm(directory, { recursive: true, force: true });
});
function app() {
  return createApp({
    staticDirectory: directory,
    authorController: new AuthorController(new AuthorService({ login: 'test', fullName: 'Test' })),
    taskController: new TaskController({
      create: async () => {
        throw new Error('Unused');
      },
      list: async () => [],
      get: async () => {
        throw new Error('Unused');
      },
      update: async () => {
        throw new Error('Unused');
      },
      delete: async () => undefined,
    }),
    authMiddleware: createAuthMiddleware('fixture'),
    writeRequestLog: () => undefined,
  });
}
it('serves index, deep links and assets; HEAD is supported', async () => {
  for (const url of ['/', '/tasks/manual']) {
    const response = await request(app())
      .get(url)
      .set('Accept', 'text/html')
      .expect(200)
      .expect('Content-Type', /text\/html/);
    expect(response.text).toContain('<title>Todo</title>');
    const csp = String(response.headers['content-security-policy']);
    expect(csp).toContain("style-src 'self' 'unsafe-inline'");
    expect(csp.split(';').find((directive) => directive.trim().startsWith('default-src'))).toBe(
      "default-src 'self'"
    );
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("frame-ancestors 'none'");
  }
  await request(app())
    .head('/tasks/manual')
    .expect(200)
    .expect('Content-Type', /text\/html/);
  await request(app())
    .get('/assets/main.js')
    .expect(200)
    .expect('Content-Type', /javascript/);
});
it('never returns SPA HTML for API/login, missing assets, dotfiles or non-GET', async () => {
  for (const url of ['/api/unknown', '/api', '/login/unknown', '/assets/missing.js', '/.env']) {
    await request(app())
      .get(url)
      .set('Accept', 'text/html')
      .set('Authorization', 'Bearer fixture')
      .expect(404)
      .expect('Content-Type', /application\/json/);
  }
  await request(app())
    .get('/api/unknown')
    .expect(401)
    .expect('Content-Type', /application\/json/);
  await request(app())
    .get('/login/')
    .expect(200)
    .expect('Content-Type', /text\/plain/);
  await request(app())
    .post('/deep/link')
    .expect(404)
    .expect('Content-Type', /application\/json/);
  await request(app()).get('/deep/link').set('Accept', 'application/json').expect(404);
});
