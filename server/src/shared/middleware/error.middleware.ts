import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError.js';
import { ErrorCode, type AppErrorCode } from '../errors/ErrorCode.js';
import { DatabaseUnavailableError } from '../errors/databaseError.js';

const statuses: Record<AppErrorCode, number> = {
  INVALID_INPUT: 400,
  UNAUTHORIZED: 401,
  NOT_FOUND: 404,
  PAYLOAD_TOO_LARGE: 413,
  DATABASE_UNAVAILABLE: 503,
  INTERNAL_ERROR: 500,
};

function classify(error: unknown): AppError {
  if (error instanceof AppError) return error;
  if (error instanceof ZodError) return new AppError(ErrorCode.INVALID_INPUT);
  // Express marks failures to decode route parameters as client errors.
  if (error instanceof URIError && 'status' in error && error.status === 400)
    return new AppError(ErrorCode.INVALID_INPUT);
  if (error instanceof DatabaseUnavailableError)
    return new AppError(ErrorCode.DATABASE_UNAVAILABLE);
  if (error instanceof Error && 'type' in error) {
    if (error.type === 'entity.too.large') return new AppError(ErrorCode.PAYLOAD_TOO_LARGE);
    if (
      [
        'entity.parse.failed',
        'request.aborted',
        'request.size.invalid',
        'encoding.unsupported',
        'charset.unsupported',
      ].includes(String(error.type))
    ) {
      return new AppError(ErrorCode.INVALID_INPUT);
    }
  }
  return new AppError(ErrorCode.INTERNAL_ERROR);
}

export const errorMiddleware: ErrorRequestHandler = (
  error: unknown,
  _request,
  response,
  next
): void => {
  if (response.headersSent) {
    next(error);
    return;
  }
  const safe = classify(error);
  response.status(statuses[safe.code]).json({ error: new AppError(safe.code).message });
};

export const notFoundMiddleware: RequestHandler = (_request, _response, next): void => {
  next(new AppError(ErrorCode.NOT_FOUND));
};
