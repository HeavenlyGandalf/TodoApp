import express from 'express';
import request from 'supertest';
import { expect, it } from 'vitest';
import { AuthorService } from './author.service.js';
import { AuthorController } from './author.controller.js';
import { createAuthorRouter, createLoginRouter } from './author.routes.js';

it('serves configured login publicly as plain text, with either trailing slash', async () => {
  const app = express();
  const controller = new AuthorController(
    new AuthorService({ login: 'configured', fullName: 'Name' })
  );
  app.use(createLoginRouter(controller));
  for (const path of ['/login/', '/login', '/login/?login=injected']) {
    const result = await request(app)
      .get(path)
      .expect(200)
      .expect('Content-Type', /text\/plain/);
    expect(result.text).toBe('configured');
  }
  await request(app).post('/login/').send({ login: 'injected' }).expect(404);
});

it('registers author handler without losing its context', async () => {
  const app = express();
  app.use(
    '/author',
    createAuthorRouter(new AuthorController(new AuthorService({ login: 'l', fullName: 'n' })))
  );
  const result = await request(app).get('/author/').expect(200);
  expect(result.body).toEqual({ login: 'l', fullName: 'n' });
});
