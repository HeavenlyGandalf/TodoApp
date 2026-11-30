import type { Request, Response } from 'express';
import type { AuthorService } from './author.service.js';

export class AuthorController {
  constructor(private readonly service: AuthorService) {}

  login = (_request: Request, response: Response): void => {
    response.status(200).type('text/plain').send(this.service.get().login);
  };

  get = (_request: Request, response: Response): void => {
    response.status(200).json(this.service.get());
  };
}
