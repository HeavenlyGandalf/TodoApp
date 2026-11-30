import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { TaskController } from './task.controller.js';

const task = {
  id: '123e4567-e89b-42d3-a456-426614174000',
  ownerLogin: 'owner',
  title: 'Title',
  runId: 'manual',
  done: false,
  createdAt: '2026-11-30T00:00:00.000Z',
};
const service = {
  create: vi.fn().mockResolvedValue(task),
  list: vi.fn().mockResolvedValue([]),
  get: vi.fn().mockResolvedValue(task),
  update: vi.fn().mockResolvedValue(task),
  delete: vi.fn().mockResolvedValue(undefined),
};
const controller = new TaskController(service);
const response = () => ({ status: vi.fn().mockReturnThis(), json: vi.fn(), end: vi.fn() });
const req = (data: object) => data as Request;

describe('TaskController', () => {
  beforeEach(() => vi.clearAllMocks());

  it('validates and trims create input, returns 201 without wrapping DTO', async () => {
    const res = response();
    await controller.create(
      req({ body: { title: ' Title ', runId: 'manual' } }),
      res as unknown as Response
    );
    expect(service.create).toHaveBeenCalledWith({ title: 'Title', runId: 'manual' });
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(task);
  });

  it.each([
    { title: 'x', runId: 'manual', ownerLogin: 'injected' },
    { title: '', runId: 'manual' },
    { title: 'x' },
  ])('rejects invalid create before calling service: %j', async (body) => {
    await expect(
      controller.create(req({ body }), response() as unknown as Response)
    ).rejects.toThrow();
    expect(service.create).not.toHaveBeenCalled();
  });

  it('returns the empty list for the validated group', async () => {
    const res = response();
    await controller.list(req({ query: { runId: 'manual' } }), res as unknown as Response);
    expect(service.list).toHaveBeenCalledWith('manual');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith([]);
  });

  it.each([{}, { runId: ['a', 'b'] }, { runId: 'a', extra: 'x' }])(
    'rejects invalid query: %j',
    async (query) => {
      await expect(
        controller.list(req({ query }), response() as unknown as Response)
      ).rejects.toThrow();
      expect(service.list).not.toHaveBeenCalled();
    }
  );

  it('propagates service rejection to Express 5', async () => {
    const failure = new Error('service failure');
    service.create.mockRejectedValueOnce(failure);
    await expect(
      controller.create(
        req({ body: { title: 'x', runId: 'manual' } }),
        response() as unknown as Response
      )
    ).rejects.toBe(failure);
  });

  it('reads by validated UUID and returns DTO', async () => {
    const res = response();
    await controller.get(req({ params: { id: task.id } }), res as unknown as Response);
    expect(service.get).toHaveBeenCalledWith(task.id);
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(task);
  });

  it('preserves done=false in patch and returns 200', async () => {
    const res = response();
    await controller.patch(
      req({ params: { id: task.id }, body: { done: false } }),
      res as unknown as Response
    );
    expect(service.update).toHaveBeenCalledWith(task.id, { done: false });
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith(task);
  });

  it('deletes and ends 204 without JSON or body', async () => {
    const res = response();
    await controller.delete(req({ params: { id: task.id } }), res as unknown as Response);
    expect(service.delete).toHaveBeenCalledWith(task.id);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.end).toHaveBeenCalledWith();
    expect(res.json).not.toHaveBeenCalled();
  });

  it.each(['get', 'patch', 'delete'] as const)(
    'rejects invalid UUID for %s before service',
    async (method) => {
      await expect(
        controller[method](
          req({ params: { id: 'invalid' }, body: { done: false } }),
          response() as unknown as Response
        )
      ).rejects.toThrow();
      expect(service.get).not.toHaveBeenCalled();
      expect(service.update).not.toHaveBeenCalled();
      expect(service.delete).not.toHaveBeenCalled();
    }
  );

  it.each([{}, { done: 'false' }, { title: 'x', id: task.id }])(
    'rejects invalid patch: %j',
    async (body) => {
      await expect(
        controller.patch(req({ params: { id: task.id }, body }), response() as unknown as Response)
      ).rejects.toThrow();
      expect(service.update).not.toHaveBeenCalled();
    }
  );

  it('does not send 204 if deletion rejects', async () => {
    const res = response();
    const error = new Error('missing task');
    service.delete.mockRejectedValueOnce(error);
    await expect(
      controller.delete(req({ params: { id: task.id } }), res as unknown as Response)
    ).rejects.toBe(error);
    expect(res.end).not.toHaveBeenCalled();
  });
});
