import { describe, expect, it, vi } from 'vitest';
import type { Request, Response } from 'express';
import { AuthorService } from './author.service.js';
import { AuthorController } from './author.controller.js';

describe('author', () => {
  it('returns configured identity, ignoring request body and protecting result from mutation', () => {
    const service = new AuthorService({ login: 'configured', fullName: 'Configured Name' });
    service.get().login = 'changed';
    const json = vi.fn();
    const response = { status: vi.fn().mockReturnThis(), json };
    new AuthorController(service).get(
      { body: { login: 'attacker', fullName: 'Injected' } } as Request,
      response as unknown as Response
    );
    expect(response.status).toHaveBeenCalledWith(200);
    expect(json).toHaveBeenCalledWith({ login: 'configured', fullName: 'Configured Name' });
  });
});
