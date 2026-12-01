import { randomUUID } from 'node:crypto';
import type { RequestHandler } from 'express';

export interface RequestLog {
  requestId: string;
  method: string;
  path: string;
  status: number;
}
export type RequestLogSink = (entry: RequestLog) => void;

// Log only known route shapes. Arbitrary path/query/header/body data may contain secrets.
function safePath(url: string): string {
  const path = url.split('?')[0];
  if (/^\/login\/?$/i.test(path)) return '/login/';
  if (/^\/api\/author\/?$/i.test(path)) return '/api/author/';
  if (/^\/api\/tasks\/?$/i.test(path)) return '/api/tasks/';
  if (/^\/api\/tasks\/[^/]+\/?$/i.test(path)) return '/api/tasks/:id/';
  return '/unknown';
}

export function createRequestLogger(write: RequestLogSink): RequestHandler {
  return (request, response, next): void => {
    const requestId = randomUUID();
    const method = ['GET', 'HEAD', 'POST', 'PATCH', 'DELETE', 'PUT', 'OPTIONS'].includes(
      request.method
    )
      ? request.method
      : 'OTHER';
    const path = safePath(request.originalUrl);
    response.setHeader('X-Request-Id', requestId);
    response.once('finish', () => {
      write({ requestId, method, path, status: response.statusCode });
    });
    next();
  };
}

export const securityHeaders: RequestHandler = (_request, response, next): void => {
  response.setHeader('X-Content-Type-Options', 'nosniff');
  response.setHeader('X-Frame-Options', 'DENY');
  response.setHeader('Referrer-Policy', 'no-referrer');
  response.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'"
  );
  response.setHeader('Cache-Control', 'no-store');
  next();
};
