import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useTasks } from './useTasks';
const session = () => ({ id: 1, token: 'test', signal: new AbortController().signal });
function deferred() {
  let resolve!: (value: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
const task = {
  id: 'id',
  ownerLogin: 'owner',
  title: 'Task',
  done: false,
  runId: 'manual',
  createdAt: '2026-01-01T00:00:00.000Z',
};
const unauthorized = () => undefined;
it('ignores stale runId results and aborts them; refresh reads external changes', async () => {
  const old = deferred();
  const fetcher = vi
    .fn()
    .mockReturnValueOnce(old.promise)
    .mockResolvedValue(Response.json([{ ...task, runId: 'new' }]));
  vi.stubGlobal('fetch', fetcher);
  const auth = session();
  const { result, rerender } = renderHook(({ runId }) => useTasks(auth, runId, unauthorized), {
    initialProps: { runId: 'manual' },
  });
  const oldSignal = fetcher.mock.calls[0][1].signal;
  rerender({ runId: 'new' });
  expect(oldSignal.aborted).toBe(true);
  await waitFor(() => expect(result.current.tasks[0]?.runId).toBe('new'));
  await act(async () => {
    old.resolve(Response.json([task]));
  });
  expect(result.current.tasks[0].runId).toBe('new');
  fetcher.mockResolvedValue(Response.json([]));
  await act(async () => {
    await result.current.refresh();
  });
  expect(result.current.tasks).toEqual([]);
});
it('does not fetch invalid runId and handles 503, 401, abort on logout/unmount', async () => {
  const fetcher = vi.fn().mockResolvedValue(Response.json({}, { status: 503 }));
  vi.stubGlobal('fetch', fetcher);
  const control = new AbortController();
  const auth = { ...session(), signal: control.signal };
  const expire = vi.fn();
  const { result, rerender, unmount } = renderHook(({ runId }) => useTasks(auth, runId, expire), {
    initialProps: { runId: '!' },
  });
  expect(fetcher).not.toHaveBeenCalled();
  expect(result.current.error).toBeTruthy();
  rerender({ runId: 'manual' });
  await waitFor(() => expect(result.current.error).toContain('недоступен'));
  fetcher.mockResolvedValue(Response.json({}, { status: 401 }));
  await act(async () => {
    await result.current.refresh();
  });
  expect(expire).toHaveBeenCalledWith(1);
  const pending = deferred();
  fetcher.mockReturnValue(pending.promise);
  act(() => {
    void result.current.refresh();
  });
  const signal = fetcher.mock.calls.at(-1)![1].signal;
  act(() => control.abort());
  expect(signal.aborted).toBe(true);
  expect(result.current.tasks).toEqual([]);
  unmount();
  await act(async () => pending.resolve(Response.json([task])));
});

it('accepts default or inline unauthorized callback without refetch loops', async () => {
  const fetcher = vi.fn().mockImplementation(async () => Response.json([]));
  vi.stubGlobal('fetch', fetcher);
  const auth = session();
  const { result, rerender } = renderHook(() => useTasks(auth));
  await waitFor(() => expect(result.current.loading).toBe(false));
  rerender();
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('TODO-054 serializes POST, ignores stale GET and reconciles uncertain failures without retry', async () => {
  const pendingRead = deferred(),
    post = deferred();
  const fetcher = vi
    .fn()
    .mockImplementation((_url: string, options: { method: string }) =>
      options.method === 'POST' ? post.promise : pendingRead.promise
    );
  vi.stubGlobal('fetch', fetcher);
  const auth = session();
  const { result } = renderHook(() => useTasks(auth));
  let create!: Promise<boolean>;
  act(() => {
    create = result.current.createTask('Task');
  });
  await act(async () => {
    expect(await result.current.createTask('duplicate')).toBe(false);
  });
  expect(fetcher.mock.calls.filter(([, o]) => o.method === 'POST')).toHaveLength(1);
  fetcher.mockImplementation(async () => Response.json([task]));
  await act(async () => {
    post.resolve(Response.json(task, { status: 201 }));
    expect(await create).toBe(true);
  });
  await act(async () => pendingRead.resolve(Response.json([])));
  expect(result.current.tasks).toEqual([task]);
  fetcher.mockImplementation(async (_url: string, options: { method: string }) => {
    if (options.method === 'POST') throw new TypeError('network');
    return Response.json([task]);
  });
  await act(async () => {
    expect(await result.current.createTask('uncertain')).toBe(false);
  });
  expect(fetcher.mock.calls.filter(([, o]) => o.method === 'POST')).toHaveLength(2);
  expect(result.current.error).toContain('соединения');
  expect(result.current.tasks).toEqual([task]);
});

it('TODO-055 locks per id, preserves false and old GET cannot overwrite PATCH', async () => {
  const patch = deferred(),
    old = deferred();
  const fetcher = vi.fn().mockImplementation(async () => Response.json([task]));
  vi.stubGlobal('fetch', fetcher);
  const auth = session();
  const { result } = renderHook(() => useTasks(auth));
  await waitFor(() => expect(result.current.tasks).toHaveLength(1));
  fetcher.mockReturnValueOnce(old.promise);
  act(() => {
    void result.current.refresh();
  });
  fetcher.mockReturnValueOnce(patch.promise);
  let update!: Promise<boolean>;
  act(() => {
    update = result.current.updateTask('id', { done: false, title: 'patched' });
  });
  await act(async () => expect(await result.current.updateTask('id', { done: true })).toBe(false));
  const changed = { ...task, title: 'patched', done: false };
  fetcher.mockImplementation(async () => Response.json([changed]));
  await act(async () => {
    patch.resolve(Response.json(changed));
    expect(await update).toBe(true);
  });
  await act(async () => old.resolve(Response.json([task])));
  expect(result.current.tasks).toEqual([changed]);
  expect(fetcher.mock.calls.filter(([, o]) => o.method === 'PATCH')).toHaveLength(1);
  expect(fetcher.mock.calls.find(([, o]) => o.method === 'PATCH')![1].body).toBe(
    '{"done":false,"title":"patched"}'
  );
});
it('TODO-055 ignores mutation response after switching group or session', async () => {
  const patch = deferred();
  const fetcher = vi.fn().mockImplementation(async () => Response.json([task]));
  vi.stubGlobal('fetch', fetcher);
  const auth = session();
  const { result, rerender } = renderHook(({ runId }) => useTasks(auth, runId), {
    initialProps: { runId: 'manual' },
  });
  await waitFor(() => expect(result.current.tasks).toHaveLength(1));
  fetcher.mockReturnValueOnce(patch.promise);
  let update!: Promise<boolean>;
  act(() => {
    update = result.current.updateTask('id', { title: 'old' });
  });
  fetcher.mockImplementation(async () => Response.json([]));
  rerender({ runId: 'new' });
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(async () => {
    patch.resolve(Response.json({ ...task, title: 'old' }));
    expect(await update).toBe(false);
  });
  expect(result.current.tasks).toEqual([]);
});

it('TODO-056 DELETE locks against PATCH and removes after success; 404 reconciles', async () => {
  const deleted = deferred();
  const fetcher = vi.fn().mockImplementation(async () => Response.json([task]));
  vi.stubGlobal('fetch', fetcher);
  const auth = session();
  const { result } = renderHook(() => useTasks(auth));
  await waitFor(() => expect(result.current.tasks).toHaveLength(1));
  fetcher.mockReturnValueOnce(deleted.promise);
  let remove!: Promise<boolean>;
  act(() => {
    remove = result.current.deleteTask('id');
  });
  await act(async () => {
    expect(await result.current.deleteTask('id')).toBe(false);
    expect(await result.current.updateTask('id', { done: true })).toBe(false);
  });
  expect(result.current.tasks).toEqual([task]);
  fetcher.mockImplementation(async () => Response.json([]));
  await act(async () => {
    deleted.resolve(new Response(null, { status: 204 }));
    expect(await remove).toBe(true);
  });
  expect(result.current.tasks).toEqual([]);
  fetcher.mockImplementation(async (_url: string, options: { method: string }) =>
    Response.json(options.method === 'DELETE' ? {} : [], {
      status: options.method === 'DELETE' ? 404 : 200,
    })
  );
  await act(async () => {
    expect(await result.current.deleteTask('id')).toBe(false);
  });
  expect(result.current.tasks).toEqual([]);
  expect(result.current.error).toContain('не найдена');
  expect(result.current.pending).toEqual([]);
});
it('TODO-056 concurrent mutations reconcile only when all settle', async () => {
  const a = deferred(),
    b = deferred();
  const second = { ...task, id: 'second' };
  const fetcher = vi.fn().mockImplementation(async () => Response.json([task, second]));
  vi.stubGlobal('fetch', fetcher);
  const auth = session();
  const { result } = renderHook(() => useTasks(auth));
  await waitFor(() => expect(result.current.tasks).toHaveLength(2));
  fetcher.mockReturnValueOnce(a.promise).mockReturnValueOnce(b.promise);
  let first!: Promise<boolean>, other!: Promise<boolean>;
  act(() => {
    first = result.current.deleteTask('id');
    other = result.current.deleteTask('second');
  });
  await act(async () => {
    a.resolve(new Response(null, { status: 204 }));
    await first;
  });
  expect(result.current.pending).toEqual(['second']);
  expect(fetcher).toHaveBeenCalledTimes(3);
  fetcher.mockImplementation(async () => Response.json([]));
  await act(async () => {
    b.resolve(new Response(null, { status: 204 }));
    await other;
  });
  expect(result.current.tasks).toEqual([]);
  expect(fetcher).toHaveBeenCalledTimes(4);
});

it('final regression: an old session 401 never expires the new session; unmount aborts GET', async () => {
  const old = deferred();
  const fetcher = vi
    .fn()
    .mockReturnValueOnce(old.promise)
    .mockImplementation(async () => Response.json([task]));
  vi.stubGlobal('fetch', fetcher);
  const expire = vi.fn();
  const first = session(),
    second = { ...session(), id: 2, token: 'new' };
  const { result, rerender, unmount } = renderHook(({ auth }) => useTasks(auth, 'manual', expire), {
    initialProps: { auth: first },
  });
  rerender({ auth: second });
  await waitFor(() => expect(result.current.tasks).toHaveLength(1));
  await act(async () => old.resolve(Response.json({}, { status: 401 })));
  expect(expire).not.toHaveBeenCalled();
  expect(result.current.tasks).toEqual([task]);
  const read = deferred();
  fetcher.mockReturnValueOnce(read.promise);
  act(() => {
    void result.current.refresh();
  });
  const signal = fetcher.mock.calls.at(-1)![1].signal;
  unmount();
  expect(signal.aborted).toBe(true);
  await act(async () => read.resolve(Response.json([])));
});

it('final regression: switching runId during post-success reconciliation returns false to the old form', async () => {
  const read = deferred();
  let reads = 0;
  const fetcher = vi.fn().mockImplementation(async (_url: string, options: { method: string }) => {
    if (options.method === 'POST') return Response.json(task, { status: 201 });
    reads++;
    return reads === 2 ? read.promise : Response.json([]);
  });
  vi.stubGlobal('fetch', fetcher);
  const auth = session();
  const { result, rerender } = renderHook(({ runId }) => useTasks(auth, runId), {
    initialProps: { runId: 'manual' },
  });
  await waitFor(() => expect(result.current.loading).toBe(false));
  let created!: Promise<boolean>;
  act(() => {
    created = result.current.createTask('Task');
  });
  await waitFor(() => expect(reads).toBe(2));
  rerender({ runId: 'new' });
  await waitFor(() => expect(result.current.loading).toBe(false));
  await act(async () => {
    read.resolve(Response.json([task]));
    expect(await created).toBe(false);
  });
  expect(result.current.tasks).toEqual([]);
});
