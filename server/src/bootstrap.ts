import { fileURLToPath } from 'node:url';
import type { EnvConfig } from './config/env.js';
import { createPool } from './infrastructure/createPool.js';
import { PostgresTaskRepository } from './tasks/task.repository.js';
import { TaskService } from './tasks/task.service.js';
import { TaskController } from './tasks/task.controller.js';
import { AuthorService } from './author/author.service.js';
import { AuthorController } from './author/author.controller.js';
import { createAuthMiddleware } from './auth/auth.middleware.js';
import { createApp } from './app.js';
import type { RequestLogSink } from './shared/middleware/request.middleware.js';

export function bootstrap(
  config: EnvConfig,
  writeRequestLog: RequestLogSink = (entry) => console.info(JSON.stringify(entry))
) {
  const pool = createPool({ url: config.DATABASE_URL, ssl: config.DATABASE_SSL });
  const repository = new PostgresTaskRepository(pool);
  const taskService = new TaskService(repository, config.MOODLE_LOGIN);
  const authorService = new AuthorService({
    login: config.MOODLE_LOGIN,
    fullName: config.MOODLE_FULL_NAME,
  });
  const app = createApp({
    taskController: new TaskController(taskService),
    authorController: new AuthorController(authorService),
    authMiddleware: createAuthMiddleware(config.API_TOKEN),
    writeRequestLog,
    ...(config.NODE_ENV === 'production'
      ? { staticDirectory: fileURLToPath(new URL('../../client/dist/', import.meta.url)) }
      : {}),
  });
  return { app, pool };
}
