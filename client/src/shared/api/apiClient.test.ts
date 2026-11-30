import { expect, it, vi } from 'vitest';
import { apiClient } from './apiClient';
it('passes bearer, JSON, signal and relative URL', async () => {
  const signal = new AbortController().signal;
  const fetcher = vi.fn().mockResolvedValue(Response.json({ done: false }));
  vi.stubGlobal('fetch', fetcher);
  expect(
    await apiClient('/api/tasks/', {
      token: 'test',
      method: 'PATCH',
      body: { done: false },
      signal,
    })
  ).toEqual({ done: false });
  expect(fetcher).toHaveBeenCalledWith(
    '/api/tasks/',
    expect.objectContaining({
      method: 'PATCH',
      signal,
      body: '{"done":false}',
      headers: { Authorization: 'Bearer test', 'Content-Type': 'application/json' },
      redirect: 'error',
    })
  );
});
it('GET has no body/content-type and 204 never parses JSON', async () => {
  const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal('fetch', fetcher);
  expect(await apiClient<void>('/api/tasks/id/', { token: 'test' })).toBeUndefined();
  expect(fetcher.mock.calls[0][1].body).toBeUndefined();
  expect(fetcher.mock.calls[0][1].headers).toEqual({ Authorization: 'Bearer test' });
});
it.each([400, 401, 404, 413, 500, 503])(
  'maps %s to safe error without response secrets',
  async (status) => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ error: 'secret' }, { status }))
    );
    await expect(apiClient('/api/tasks/', { token: 'test' })).rejects.toMatchObject({ status });
    await expect(apiClient('/api/tasks/', { token: 'test' })).rejects.not.toHaveProperty(
      'message',
      'secret'
    );
  }
);
it('handles network error once without retries', async () => {
  const fetcher = vi.fn().mockRejectedValue(new TypeError('secret'));
  vi.stubGlobal('fetch', fetcher);
  await expect(
    apiClient('/api/tasks/', { token: 'test', method: 'POST', body: {} })
  ).rejects.toMatchObject({ status: 0 });
  expect(fetcher).toHaveBeenCalledTimes(1);
});
it('preserves abort including during body decoding', async () => {
  const abort = new DOMException('Aborted', 'AbortError');
  const fetcher = vi.fn().mockRejectedValue(abort);
  vi.stubGlobal('fetch', fetcher);
  await expect(apiClient('/api/tasks/', { token: 'test' })).rejects.toBe(abort);
  fetcher.mockResolvedValue({
    ok: true,
    status: 200,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: () => Promise.reject(abort),
  });
  await expect(apiClient('/api/tasks/', { token: 'test' })).rejects.toBe(abort);
});
it.each([
  new Response('bad', { headers: { 'content-type': 'application/json' } }),
  new Response('<html>'),
])('rejects invalid JSON and content type', async (response) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response));
  await expect(apiClient('/api/tasks/', { token: 'test' })).rejects.toMatchObject({ status: 502 });
});
it.each(['https://example.com', '//example.com', '/api/\\evil'])(
  'rejects unsafe endpoint %s before fetch',
  async (path) => {
    const fetcher = vi.fn();
    vi.stubGlobal('fetch', fetcher);
    await expect(apiClient(path, { token: 'test' })).rejects.toMatchObject({ status: 0 });
    expect(fetcher).not.toHaveBeenCalled();
  }
);
