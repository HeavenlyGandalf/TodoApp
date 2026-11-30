import { describe, expect, it } from 'vitest';
import { DatabaseUnavailableError, withDatabaseErrors } from './databaseError.js';

describe('database errors', () => {
  it.each([
    'ENOTFOUND',
    'EAI_AGAIN',
    'ECONNREFUSED',
    'ECONNRESET',
    'ETIMEDOUT',
    '57P01',
    '57P02',
    '57P03',
    '53300',
    '08006',
  ])('sanitizes availability failure %s', async (code) => {
    const secret = Object.assign(new Error('secret connection SQL'), { code });
    const error = await withDatabaseErrors(() => Promise.reject(secret)).catch(
      (value: unknown) => value
    );
    expect(error).toBeInstanceOf(DatabaseUnavailableError);
    expect(String(error)).not.toContain('secret');
    expect(JSON.stringify(error)).not.toContain('secret');
  });
  it.each(['42601', '42P01', '23505', '23514', '42804', '08P01', '57014'])(
    'preserves defect %s',
    async (code) => {
      const error = Object.assign(new Error('defect'), { code });
      await expect(withDatabaseErrors(() => Promise.reject(error))).rejects.toBe(error);
    }
  );
  it('preserves unknown failures and successful values', async () => {
    const error = new TypeError('bug');
    await expect(withDatabaseErrors(() => Promise.reject(error))).rejects.toBe(error);
    await expect(withDatabaseErrors(() => Promise.resolve(false))).resolves.toBe(false);
  });
});

it.each([
  'timeout exceeded when trying to connect',
  'Connection terminated due to connection timeout',
  'Connection terminated unexpectedly',
])('sanitizes pg availability errors without a code: %s', async (message) => {
  await expect(withDatabaseErrors(() => Promise.reject(new Error(message)))).rejects.toBeInstanceOf(
    DatabaseUnavailableError
  );
});
