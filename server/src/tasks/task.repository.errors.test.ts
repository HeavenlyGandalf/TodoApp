import { Pool } from 'pg';
import { expect, it, vi } from 'vitest';
import type { Task } from '@todo/contracts';
import { PostgresTaskRepository } from './task.repository.js';
import { DatabaseUnavailableError } from '../shared/errors/databaseError.js';

it.each(['create', 'list', 'get', 'update', 'delete'])(
  'classifies availability errors and preserves SQL defects for %s',
  async (operation) => {
    const pool = new Pool();
    const repository = new PostgresTaskRepository(pool);
    const task: Task = {
      id: 'id',
      ownerLogin: 'owner',
      title: 'A',
      runId: 'manual',
      done: false,
      createdAt: '2026-11-30T00:00:00.000Z',
    };
    const execute = () => {
      switch (operation) {
        case 'create':
          return repository.create(task);
        case 'list':
          return repository.findAll('owner', 'manual');
        case 'get':
          return repository.findById('owner', 'id');
        case 'update':
          return repository.update('owner', 'id', { done: false });
        default:
          return repository.delete('owner', 'id');
      }
    };
    const query = vi.spyOn(pool, 'query');
    try {
      query.mockRejectedValueOnce(
        Object.assign(new Error('private connection info'), { code: 'ECONNREFUSED' })
      );
      await expect(execute()).rejects.toBeInstanceOf(DatabaseUnavailableError);
      const defect = Object.assign(new Error('SQL defect'), { code: '42601' });
      query.mockRejectedValueOnce(defect);
      await expect(execute()).rejects.toBe(defect);
    } finally {
      query.mockRestore();
      await pool.end();
    }
  }
);
