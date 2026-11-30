import { expect, it } from 'vitest';
import { AppError } from './AppError.js';
import { ErrorCode } from './ErrorCode.js';

it.each(Object.values(ErrorCode))(
  'preserves semantic code %s without HTTP dependencies',
  (code) => {
    const error = new AppError(code);
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe(code);
    expect(error.message.length).toBeGreaterThan(0);
    expect(error).not.toHaveProperty('status');
    expect(error.name).toBe('AppError');
  }
);
