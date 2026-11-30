import type { Author } from '@todo/contracts';

export class AuthorService {
  constructor(private readonly author: Readonly<Author>) {}

  get(): Author {
    return { login: this.author.login, fullName: this.author.fullName };
  }
}
