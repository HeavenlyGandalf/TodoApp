import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './AuthContext';
function deferred() {
  let resolve!: (value: Response) => void;
  const promise = new Promise<Response>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}
const author = { login: 'test', fullName: 'Test' };
it('ignores old login success and old 401 after a new session', async () => {
  const old = deferred();
  const fetcher = vi.fn().mockReturnValueOnce(old.promise).mockResolvedValue(Response.json(author));
  vi.stubGlobal('fetch', fetcher);
  const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  let oldLogin!: Promise<boolean>;
  act(() => {
    oldLogin = result.current.login('old');
  });
  await act(async () => {
    await result.current.login('new');
  });
  const id = result.current.session!.id;
  await act(async () => {
    old.resolve(Response.json({ error: 'no' }, { status: 401 }));
    await oldLogin;
  });
  expect(result.current.session?.token).toBe('new');
  expect(result.current.error).toBeNull();
  act(() => result.current.expire(id - 1));
  expect(result.current.session?.token).toBe('new');
  const signal = result.current.session!.signal;
  act(() => result.current.expire(id));
  expect(signal.aborted).toBe(true);
  expect(result.current.session).toBeNull();
});
it('logout and unmount abort pending login and ignore late success', async () => {
  const pending = deferred();
  const fetcher = vi.fn().mockReturnValue(pending.promise);
  vi.stubGlobal('fetch', fetcher);
  const { result, unmount } = renderHook(useAuth, { wrapper: AuthProvider });
  let login!: Promise<boolean>;
  act(() => {
    login = result.current.login('test');
  });
  const signal = fetcher.mock.calls[0][1].signal;
  act(() => result.current.logout());
  expect(signal.aborted).toBe(true);
  await act(async () => {
    pending.resolve(Response.json(author));
    expect(await login).toBe(false);
  });
  expect(result.current.session).toBeNull();
  act(() => {
    void result.current.login('second');
  });
  const second = fetcher.mock.calls[1][1].signal;
  unmount();
  expect(second.aborted).toBe(true);
});
it('shows safe login failure and clears it on next login', async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(Response.json({}, { status: 401 }))
    .mockResolvedValueOnce(Response.json(author));
  vi.stubGlobal('fetch', fetcher);
  const { result } = renderHook(useAuth, { wrapper: AuthProvider });
  await act(async () => {
    expect(await result.current.login('wrong')).toBe(false);
  });
  expect(result.current.error).toBeTruthy();
  await act(async () => {
    expect(await result.current.login('valid')).toBe(true);
  });
  expect(result.current.error).toBeNull();
});
