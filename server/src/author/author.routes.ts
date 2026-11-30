import { Router } from 'express';
import type { AuthorController } from './author.controller.js';

export function createLoginRouter(controller: AuthorController): Router {
  const router = Router();
  router.get('/login/', controller.login);
  return router;
}

export function createAuthorRouter(controller: AuthorController): Router {
  const router = Router();
  router.get('/', controller.get);
  return router;
}
