import { describe, expect, it, vi } from 'vitest';
import type { Task } from '@todo/contracts';
import type { TaskRepository } from './task.repository.js';
import { TaskService } from './task.service.js';

function setup() {
  const repository = {
    create: vi.fn<TaskRepository['create']>(async (task) => task),
    findAll: vi.fn<TaskRepository['findAll']>(),
    findById: vi.fn<TaskRepository['findById']>(),
    update: vi.fn<TaskRepository['update']>(),
    delete: vi.fn<TaskRepository['delete']>(),
  } satisfies TaskRepository;
  return { repository, service: new TaskService(repository, 'configured-owner') };
}
const task: Task = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  ownerLogin: 'configured-owner',
  title: 'A',
  runId: 'manual',
  done: true,
  createdAt: '2026-11-30T12:00:00.000Z',
};

describe('TaskService create', () => {
  it('generates server fields and persists/returns the repository result', async () => {
    const { service, repository } = setup();
    const before = Date.now();
    const forged = {
      title: 'A',
      runId: 'manual',
      ownerLogin: 'forged',
      done: true,
      id: 'forged',
      createdAt: 'forged',
    };
    const result = await service.create(forged);
    expect(result).toMatchObject({
      title: 'A',
      runId: 'manual',
      ownerLogin: 'configured-owner',
      done: false,
    });
    expect(result.id).toMatch(/^[0-9a-f-]{14}4[0-9a-f-]{21}$/);
    expect(result.createdAt).toBe(new Date(result.createdAt).toISOString());
    expect(Date.parse(result.createdAt)).toBeGreaterThanOrEqual(before);
    expect(Date.parse(result.createdAt)).toBeLessThanOrEqual(Date.now());
    expect(repository.create).toHaveBeenCalledWith(result);
    expect((await service.create(forged)).id).not.toBe(result.id);
  });
  it('returns repository output and propagates failure', async () => {
    const { service, repository } = setup();
    repository.create.mockResolvedValueOnce(task);
    expect(await service.create({ title: 'A', runId: 'manual' })).toBe(task);
    const error = new Error('repository failure');
    repository.create.mockRejectedValueOnce(error);
    await expect(service.create({ title: 'A', runId: 'manual' })).rejects.toBe(error);
  });
});

import { AppError } from '../shared/errors/AppError.js';
import { ErrorCode } from '../shared/errors/ErrorCode.js';

describe('TaskService reads', () => {
  it('scopes list by configured owner and requested run, including empty list', async () => {
    const { service, repository } = setup();
    repository.findAll.mockResolvedValueOnce([task]).mockResolvedValueOnce([]);
    expect(await service.list('manual')).toEqual([task]);
    expect(await service.list('empty')).toEqual([]);
    expect(repository.findAll.mock.calls).toEqual([
      ['configured-owner', 'manual'],
      ['configured-owner', 'empty'],
    ]);
  });
  it('scopes get and reports semantic not found', async () => {
    const { service, repository } = setup();
    repository.findById.mockResolvedValueOnce(task).mockResolvedValueOnce(null);
    expect(await service.get(task.id)).toBe(task);
    await expect(service.get('absent')).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    repository.findById.mockResolvedValueOnce(null);
    await expect(service.get('absent')).rejects.toBeInstanceOf(AppError);
    expect(repository.findById).toHaveBeenCalledWith('configured-owner', task.id);
  });
  it('does not turn read failures into missing records', async () => {
    const { service, repository } = setup();
    const error = new Error('failure');
    repository.findById.mockRejectedValueOnce(error);
    repository.findAll.mockRejectedValueOnce(error);
    await expect(service.get(task.id)).rejects.toBe(error);
    await expect(service.list('manual')).rejects.toBe(error);
  });
});

describe('TaskService mutations', () => {
  it('updates false atomically with owner scope and no preliminary read', async () => {
    const { service, repository } = setup();
    const changed = { ...task, done: false };
    repository.update.mockResolvedValueOnce(changed);
    expect(await service.update(task.id, { done: false })).toBe(changed);
    expect(repository.update).toHaveBeenCalledWith('configured-owner', task.id, { done: false });
    expect(repository.findById).not.toHaveBeenCalled();
    expect(repository.create).not.toHaveBeenCalled();
  });
  it('reports missing update and preserves repository failures', async () => {
    const { service, repository } = setup();
    repository.update.mockResolvedValueOnce(null);
    await expect(service.update(task.id, { title: 'B' })).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
    const error = new Error('defect');
    repository.update.mockRejectedValueOnce(error);
    await expect(service.update(task.id, { done: true })).rejects.toBe(error);
  });
  it('deletes with owner scope and reports missing records', async () => {
    const { service, repository } = setup();
    repository.delete.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    await expect(service.delete(task.id)).resolves.toBeUndefined();
    await expect(service.delete(task.id)).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
    expect(repository.delete).toHaveBeenCalledWith('configured-owner', task.id);
    expect(repository.findById).not.toHaveBeenCalled();
    const error = new Error('defect');
    repository.delete.mockRejectedValueOnce(error);
    await expect(service.delete(task.id)).rejects.toBe(error);
  });
});
