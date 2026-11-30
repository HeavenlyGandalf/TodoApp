import express from 'express';
import path from 'node:path';
import type { Express, RequestHandler } from 'express';
import type { AuthorController } from './author/author.controller.js';
import { createAuthorRouter, createLoginRouter } from './author/author.routes.js';
import type { TaskController } from './tasks/task.controller.js';
import { createTaskRouter } from './tasks/task.routes.js';
import { errorMiddleware, notFoundMiddleware } from './shared/middleware/error.middleware.js';
import {
  createRequestLogger,
  securityHeaders,
  type RequestLogSink,
} from './shared/middleware/request.middleware.js';

export interface AppDependencies {
  authorController: AuthorController;
  taskController: TaskController;
  authMiddleware: RequestHandler;
  writeRequestLog: RequestLogSink;
  staticDirectory?: string;
}

export function createApp(dependencies: AppDependencies): Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(createRequestLogger(dependencies.writeRequestLog));
  app.use(securityHeaders);
  app.use(createLoginRouter(dependencies.authorController));
  app.use('/api', dependencies.authMiddleware, express.json({ limit: '16kb' }));
  app.use('/api/author', createAuthorRouter(dependencies.authorController));
  app.use('/api/tasks', createTaskRouter(dependencies.taskController));
  app.use('/api', notFoundMiddleware);
  app.use('/login', notFoundMiddleware);
  if (dependencies.staticDirectory) {
    const directory = path.resolve(dependencies.staticDirectory);
    app.use(express.static(directory, { index: false, redirect: false, dotfiles: 'deny' }));
    app.use((req, res, next) => {
      if (
        (req.method !== 'GET' && req.method !== 'HEAD') ||
        !req.accepts('html') ||
        req.path.split('/').some((segment) => segment.includes('.'))
      )
        return next();
      res.sendFile(path.join(directory, 'index.html'), (error) => {
        if (error) next(error);
      });
    });
  }
  app.use(notFoundMiddleware);
  app.use(errorMiddleware);
  return app;
}
