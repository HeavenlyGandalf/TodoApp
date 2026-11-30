import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { AuthScreen } from './AuthScreen';
import { AuthProvider } from '../model/AuthProvider';
it('retains token on failed login and never writes browser storage', async () => {
  const local = vi.spyOn(Storage.prototype, 'setItem');
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({}, { status: 401 })));
  render(
    <AuthProvider>
      <AuthScreen />
    </AuthProvider>
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Токен'), 'private-test-token');
  await user.click(screen.getByRole('button', { name: 'Войти' }));
  await screen.findByRole('alert');
  expect((screen.getByLabelText('Токен') as HTMLInputElement).value).toBe('private-test-token');
  expect(local).not.toHaveBeenCalled();
});
it('blocks duplicate submit while authenticating and clears only after success', async () => {
  let resolve!: (r: Response) => void;
  const fetcher = vi.fn().mockReturnValue(
    new Promise<Response>((r) => {
      resolve = r;
    })
  );
  vi.stubGlobal('fetch', fetcher);
  render(
    <AuthProvider>
      <AuthScreen />
    </AuthProvider>
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Токен'), 'test');
  await user.click(screen.getByRole('button', { name: 'Войти' }));
  await user.click(screen.getByRole('button', { name: 'Войти' }));
  expect(fetcher).toHaveBeenCalledTimes(1);
  resolve(Response.json({ login: 'test', fullName: 'Test' }));
  await waitFor(() => expect((screen.getByLabelText('Токен') as HTMLInputElement).value).toBe(''));
});
