import { expect, it, vi } from 'vitest';
import { getAuthor } from './authorApi';
it('GETs relative author route with supplied token and cancellation', async () => {
  const author = { login: 'test', fullName: 'Test Author' };
  const fetcher = vi.fn().mockResolvedValue(Response.json(author));
  vi.stubGlobal('fetch', fetcher);
  const signal = new AbortController().signal;
  expect(await getAuthor('entered-token', signal)).toEqual(author);
  expect(fetcher).toHaveBeenCalledWith(
    '/api/author/',
    expect.objectContaining({
      method: 'GET',
      signal,
      headers: { Authorization: 'Bearer entered-token' },
    })
  );
});
it('propagates authentication failure', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(Response.json({ error: 'Unauthorized' }, { status: 401 }))
  );
  await expect(getAuthor('wrong')).rejects.toMatchObject({ status: 401 });
});
