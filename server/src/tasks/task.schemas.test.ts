import { describe, expect, it } from 'vitest';
import { runIdSchema, titleSchema } from './task.schemas.js';

describe('title and runId', () => {
  it.each([0, 1, 200, 201])('counts %i Unicode code points', (length) => {
    expect(titleSchema.safeParse('😀'.repeat(length)).success).toBe(length >= 1 && length <= 200);
  });
  it('trims Unicode whitespace and preserves internal spacing', () => {
    expect(titleSchema.parse('\u00a0 A  B \n')).toBe('A  B');
    expect(titleSchema.safeParse('\u00a0 \n').success).toBe(false);
  });
  it.each([0, 1, 64, 65])('accepts only runId length %i within bounds', (length) => {
    expect(runIdSchema.safeParse('x'.repeat(length)).success).toBe(length >= 1 && length <= 64);
  });
  it('accepts ASCII identifiers without trimming', () => {
    expect(runIdSchema.parse('aB_09-')).toBe('aB_09-');
    for (const value of ['я', 'with space', ' x', 'x\n', '!', '😀']) {
      expect(runIdSchema.safeParse(value).success).toBe(false);
    }
  });
  it.each([null, undefined, 1, false, [], {}])('rejects non-string %j', (value) => {
    expect(titleSchema.safeParse(value).success).toBe(false);
    expect(runIdSchema.safeParse(value).success).toBe(false);
  });
});

import {
  createTaskSchema,
  updateTaskSchema,
  taskParamsSchema,
  taskListQuerySchema,
} from './task.schemas.js';

describe('request schemas', () => {
  it('parses only client-owned create fields', () => {
    expect(createTaskSchema.parse({ title: ' A ', runId: 'manual' })).toEqual({
      title: 'A',
      runId: 'manual',
    });
    for (const extra of [
      { id: 'id' },
      { ownerLogin: 'other' },
      { createdAt: 'date' },
      { done: true },
    ]) {
      expect(createTaskSchema.safeParse({ title: 'A', runId: 'manual', ...extra }).success).toBe(
        false
      );
    }
  });
  it.each([{}, { title: 'A' }, { runId: 'manual' }, { title: 5, runId: 'manual' }, null, []])(
    'rejects invalid create %j',
    (value) => {
      expect(createTaskSchema.safeParse(value).success).toBe(false);
    }
  );
  it('accepts false and trims patch title', () => {
    expect(updateTaskSchema.parse({ done: false })).toEqual({ done: false });
    expect(updateTaskSchema.parse({ title: ' B ', done: true })).toEqual({
      title: 'B',
      done: true,
    });
  });
  it.each([
    {},
    { title: undefined },
    { done: undefined },
    { done: 'false' },
    { done: 0 },
    { done: null },
    { runId: 'other' },
    { title: ' ' },
    { title: 'A', ownerLogin: 'x' },
    null,
    [],
  ])('rejects invalid patch %j', (value) => {
    expect(updateTaskSchema.safeParse(value).success).toBe(false);
  });
  it('requires scalar runId and a UUID id', () => {
    expect(taskListQuerySchema.parse({ runId: 'manual' })).toEqual({ runId: 'manual' });
    for (const value of [
      {},
      { runId: ['a', 'b'] },
      { runId: { key: 'a' } },
      { runId: 'x', extra: 'y' },
    ]) {
      expect(taskListQuerySchema.safeParse(value).success).toBe(false);
    }
    expect(taskParamsSchema.parse({ id: '123e4567-e89b-42d3-a456-426614174000' })).toHaveProperty(
      'id'
    );
    for (const id of ['bad', '', 123, undefined])
      expect(taskParamsSchema.safeParse({ id }).success).toBe(false);
  });
});

it.each(['\u0000', '\u0000A', 'A\u0000B', 'A\u0000'])(
  'rejects NUL in title for create and update: %j',
  (title) => {
    expect(titleSchema.safeParse(title).success).toBe(false);
    expect(createTaskSchema.safeParse({ title, runId: 'manual' }).success).toBe(false);
    expect(updateTaskSchema.safeParse({ title }).success).toBe(false);
    expect(updateTaskSchema.safeParse({ title, done: false }).success).toBe(false);
  }
);
