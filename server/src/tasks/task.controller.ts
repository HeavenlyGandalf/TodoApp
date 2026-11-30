import type { Request, Response } from 'express';
import type { TaskService } from './task.service.js';
import {
  createTaskSchema,
  taskListQuerySchema,
  taskParamsSchema,
  updateTaskSchema,
} from './task.schemas.js';

export class TaskController {
  constructor(
    private readonly service: Pick<TaskService, 'create' | 'list' | 'get' | 'update' | 'delete'>
  ) {}

  create = async (request: Request, response: Response): Promise<void> => {
    const input = createTaskSchema.parse(request.body);
    response.status(201).json(await this.service.create(input));
  };

  list = async (request: Request, response: Response): Promise<void> => {
    const { runId } = taskListQuerySchema.parse(request.query);
    response.status(200).json(await this.service.list(runId));
  };

  get = async (request: Request, response: Response): Promise<void> => {
    const { id } = taskParamsSchema.parse(request.params);
    response.status(200).json(await this.service.get(id));
  };

  patch = async (request: Request, response: Response): Promise<void> => {
    const { id } = taskParamsSchema.parse(request.params);
    const input = updateTaskSchema.parse(request.body);
    response.status(200).json(await this.service.update(id, input));
  };

  delete = async (request: Request, response: Response): Promise<void> => {
    const { id } = taskParamsSchema.parse(request.params);
    await this.service.delete(id);
    response.status(204).end();
  };
}
