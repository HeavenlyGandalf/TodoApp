import { expect, it, vi } from 'vitest';
import { tasksApi } from './tasksApi';
it('uses exact relative CRUD routes, query encoding, typed bodies and trailing slash', async () => {
  const fetcher = vi.fn().mockImplementation(async () => Response.json({}));
  vi.stubGlobal('fetch', fetcher);
  const context = { token: 'test', signal: new AbortController().signal };
  await tasksApi.list('a & b', context);
  await tasksApi.get('id', context);
  await tasksApi.create({ title: 'create', runId: 'manual' }, context);
  await tasksApi.update('id', { done: false }, context);
  fetcher.mockResolvedValueOnce(new Response(null, { status: 204 }));
  expect(await tasksApi.delete('id', context)).toBeUndefined();
  expect(fetcher.mock.calls.map(([url, options]) => [url, options.method, options.body])).toEqual([
    ['/api/tasks/?runId=a+%26+b', 'GET', undefined],
    ['/api/tasks/id/', 'GET', undefined],
    ['/api/tasks/', 'POST', '{"title":"create","runId":"manual"}'],
    ['/api/tasks/id/', 'PATCH', '{"done":false}'],
    ['/api/tasks/id/', 'DELETE', undefined],
  ]);
  for (const [, options] of fetcher.mock.calls) {
    expect(options.signal).toBe(context.signal);
    expect(options.headers.Authorization).toBe('Bearer test');
  }
});
it('propagates server failure without retry', async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({}, { status: 503 }));
  vi.stubGlobal('fetch', fetcher);
  await expect(
    tasksApi.create({ title: 'x', runId: 'manual' }, { token: 'test' })
  ).rejects.toMatchObject({ status: 503 });
  expect(fetcher).toHaveBeenCalledTimes(1);
});
