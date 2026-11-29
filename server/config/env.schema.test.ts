import { afterEach, describe, expect, it } from 'vitest';
import { loadEnv } from '../src/config/env';

const BASE_ENV: Record<string, string> = {
  NODE_ENV: 'development',
  PORT: '3000',
  MOODLE_LOGIN: 'testuser',
  MOODLE_FULL_NAME: 'Test User',
  API_TOKEN: 'test_token',
  DATABASE_URL: 'postgresql://user:password@localhost:5432/todoapp',
  DATABASE_SSL: 'false',
};

const originalEnv = process.env;

function useEnv(overrides: Record<string, string | undefined> = {}): void {
  const merged: Record<string, string> = { ...BASE_ENV };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) {
      delete merged[key];
    } else {
      merged[key] = value;
    }
  }
  process.env = merged as unknown as NodeJS.ProcessEnv;
}

afterEach(() => {
  process.env = originalEnv;
});

describe('envSchema / loadEnv', () => {
  it('parses a valid environment and converts PORT and DATABASE_SSL', () => {
    useEnv();

    const env = loadEnv();

    expect(env.NODE_ENV).toBe('development');
    expect(env.PORT).toBe(3000);
    expect(env.DATABASE_SSL).toBe(false);
    expect(env.MOODLE_LOGIN).toBe('testuser');
    expect(env.MOODLE_FULL_NAME).toBe('Test User');
    expect(env.API_TOKEN).toBe('test_token');
    expect(env.DATABASE_URL).toBe('postgresql://user:password@localhost:5432/todoapp');
    expect(env.PUBLIC_URL).toBeUndefined();
  });

  it('defaults NODE_ENV to development when omitted', () => {
    useEnv({ NODE_ENV: undefined });

    expect(loadEnv().NODE_ENV).toBe('development');
  });

  it('accepts both boolean DATABASE_SSL spellings', () => {
    useEnv({ DATABASE_SSL: 'true' });
    expect(loadEnv().DATABASE_SSL).toBe(true);

    useEnv({ DATABASE_SSL: 'false' });
    expect(loadEnv().DATABASE_SSL).toBe(false);
  });

  it('accepts PUBLIC_URL when provided', () => {
    useEnv({ PUBLIC_URL: 'https://example.com' });

    expect(loadEnv().PUBLIC_URL).toBe('https://example.com');
  });

  it.each(['MOODLE_LOGIN', 'MOODLE_FULL_NAME', 'API_TOKEN', 'DATABASE_URL'])(
    'rejects missing mandatory field %s',
    (field) => {
      useEnv({ [field]: undefined });

      expect(() => loadEnv()).toThrow(/Invalid environment variables/);
    }
  );

  it.each(['1', '65535'])('accepts PORT boundary %s', (port) => {
    useEnv({ PORT: port });

    expect(loadEnv().PORT).toBe(Number(port));
  });

  it.each(['0', '65536', '1.5', '3000junk', '1e3', '', ' 3000', '-1', 'abc'])(
    'rejects invalid PORT %s',
    (port) => {
      useEnv({ PORT: port });

      expect(() => loadEnv()).toThrow(/Invalid environment variables/);
    }
  );

  it.each(['maybe', 'TRUE', '1', ''])('rejects invalid DATABASE_SSL %s', (value) => {
    useEnv({ DATABASE_SSL: value });

    expect(() => loadEnv()).toThrow(/Invalid environment variables/);
  });

  it('does not expose secret values in the validation message', () => {
    const apiToken = 'SENTINEL_API_TOKEN_9f3c';
    const dbPassword = 'SENTINEL_DB_PASSWORD_7a1b';
    useEnv({
      PORT: 'not-a-port',
      API_TOKEN: apiToken,
      DATABASE_URL: `postgresql://user:${dbPassword}@localhost:5432/todoapp`,
    });

    let caught: unknown;
    try {
      loadEnv();
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(Error);
    const message = (caught as Error).message;
    expect(message).toMatch(/Invalid environment variables/);
    expect(message).toContain('PORT');
    expect(message).not.toContain(apiToken);
    expect(message).not.toContain(dbPassword);
  });
});
