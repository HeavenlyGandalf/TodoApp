import { expect, it } from 'vitest';
import { assertTestDatabase } from './databaseTarget.js';

it('rejects unsafe database targets before any connection is created', () => {
  for (const url of [
    'postgresql://test:pass@localhost:5432/todoapp',
    'postgresql://test:pass@remote.example/todoapp_batch02_test',
    'invalid',
  ])
    expect(() => assertTestDatabase(url)).toThrow();
  expect(() =>
    assertTestDatabase(
      'postgresql://test:pass@127.0.0.1:5433/todoapp_batch02_test',
      'postgresql://other:other@localhost:5433/todoapp_batch02_test'
    )
  ).toThrow();
  expect(() =>
    assertTestDatabase(
      'postgresql://test:pass@127.0.0.1:5433/todoapp_batch02_test',
      'postgresql://dev:dev@localhost:5432/todoapp'
    )
  ).not.toThrow();
});
