import type { IncomingMessage, ServerResponse } from 'node:http';
import { createTokenValidator } from './tokenValidator.js';

// Mount on /api before express.json(). Node HTTP types also accept Express's
// extended request/response, without coupling token validation to the framework.
export function createAuthMiddleware(token: string) {
  const validate = createTokenValidator(token);
  return (request: IncomingMessage, response: ServerResponse, next: () => void): void => {
    const authorizationCount = request.rawHeaders.filter(
      (value, index) => index % 2 === 0 && value.toLowerCase() === 'authorization'
    ).length;
    if (authorizationCount !== 1 || !validate(request.headers.authorization)) {
      response.statusCode = 401;
      response.setHeader('Content-Type', 'application/json; charset=utf-8');
      response.end(JSON.stringify({ error: 'Unauthorized' }));
      return;
    }
    next();
  };
}
