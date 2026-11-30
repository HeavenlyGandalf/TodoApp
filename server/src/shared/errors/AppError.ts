import type { AppErrorCode } from './ErrorCode.js';

const messages: Record<AppErrorCode, string> = {
  INVALID_INPUT: 'Invalid input',
  UNAUTHORIZED: 'Unauthorized',
  NOT_FOUND: 'Task not found',
  PAYLOAD_TOO_LARGE: 'Payload too large',
  DATABASE_UNAVAILABLE: 'Database unavailable',
  INTERNAL_ERROR: 'Internal server error',
};

export class AppError extends Error {
  constructor(public readonly code: AppErrorCode) {
    super(messages[code]);
    this.name = 'AppError';
  }
}
