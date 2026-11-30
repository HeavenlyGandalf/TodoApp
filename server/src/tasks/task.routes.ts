import { Router } from 'express';
import type { TaskController } from './task.controller.js';

export function createTaskRouter(controller: TaskController): Router {
  const router = Router();
  router.route('/').post(controller.create).get(controller.list);
  router.route('/:id/').get(controller.get).patch(controller.patch).delete(controller.delete);
  return router;
}
