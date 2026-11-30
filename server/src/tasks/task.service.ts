import { randomUUID } from 'node:crypto';
import type { CreateTaskRequest, UpdateTaskRequest, Task } from '@todo/contracts';
import { AppError } from '../shared/errors/AppError.js';
import { ErrorCode } from '../shared/errors/ErrorCode.js';
import type { TaskRepository } from './task.repository.js';

export class TaskService {
  constructor(
    private readonly repository: TaskRepository,
    private readonly ownerLogin: string
  ) {}

  create(input: CreateTaskRequest): Promise<Task> {
    return this.repository.create({
      id: randomUUID(),
      ownerLogin: this.ownerLogin,
      title: input.title,
      runId: input.runId,
      done: false,
      createdAt: new Date().toISOString(),
    });
  }
  list(runId: string): Promise<Task[]> {
    return this.repository.findAll(this.ownerLogin, runId);
  }

  async get(id: string): Promise<Task> {
    const task = await this.repository.findById(this.ownerLogin, id);
    if (!task) throw new AppError(ErrorCode.NOT_FOUND);
    return task;
  }
  async update(id: string, input: UpdateTaskRequest): Promise<Task> {
    const task = await this.repository.update(this.ownerLogin, id, input);
    if (!task) throw new AppError(ErrorCode.NOT_FOUND);
    return task;
  }

  async delete(id: string): Promise<void> {
    if (!(await this.repository.delete(this.ownerLogin, id))) {
      throw new AppError(ErrorCode.NOT_FOUND);
    }
  }
}
