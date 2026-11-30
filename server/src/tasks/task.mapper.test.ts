import { describe, expect, it } from 'vitest';
import { toTaskDto } from './task.mapper.js';

describe('toTaskDto', () => {
  it('maps all fields and preserves the UTC instant and false', () => {
    expect(
      toTaskDto({
        id: 'id',
        owner_login: 'owner',
        title: 'Title',
        done: false,
        run_id: 'manual',
        created_at: new Date('2026-11-29T15:04:05.123+03:00'),
      })
    ).toEqual({
      id: 'id',
      ownerLogin: 'owner',
      title: 'Title',
      done: false,
      runId: 'manual',
      createdAt: '2026-11-29T12:04:05.123Z',
    });
  });
});
