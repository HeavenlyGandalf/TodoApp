import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { App } from '../src/app/App';
import { AppProviders } from '../src/app/AppProviders';
const task = {
  id: 'id',
  title: 'Old response',
  done: false,
  runId: 'manual',
  ownerLogin: 'test',
  createdAt: '2026-01-01T00:00:00.000Z',
};
async function login(token = 'fixture') {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Токен'), token);
  await user.click(screen.getByRole('button', { name: 'Войти' }));
  await screen.findByRole('button', { name: 'Выйти' });
  return user;
}
it.each([200, 401])(
  'ignores stale GET %s after runId change, even when transport ignores abort',
  async (status) => {
    let finish!: (response: Response) => void;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => {
        if (url === '/api/author/') return Response.json({ login: 'test', fullName: 'Test' });
        if (url.includes('runId=manual'))
          return new Promise<Response>((resolve) => {
            finish = resolve;
          });
        return Response.json([]);
      })
    );
    render(
      <AppProviders>
        <App />
      </AppProviders>
    );
    const user = await login();
    await user.clear(screen.getByLabelText('Группа задач (runId)'));
    await user.type(screen.getByLabelText('Группа задач (runId)'), 'next');
    await user.click(screen.getByRole('button', { name: 'Применить' }));
    await screen.findByText('В этой группе пока нет дел');
    await act(async () => {
      finish(Response.json(status === 200 ? [task] : { error: 'Unauthorized' }, { status }));
    });
    expect(screen.queryByText('Old response')).toBeNull();
    expect(screen.getByRole('button', { name: 'Выйти' })).toBeTruthy();
  }
);
it('late 401 after logout does not expire a new session', async () => {
  let finish!: (response: Response) => void;
  let reads = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url === '/api/author/') return Response.json({ login: 'test', fullName: 'Test' });
      if (++reads === 1)
        return new Promise<Response>((resolve) => {
          finish = resolve;
        });
      return Response.json([]);
    })
  );
  render(
    <AppProviders>
      <App />
    </AppProviders>
  );
  const user = await login();
  await user.click(screen.getByRole('button', { name: 'Выйти' }));
  await login('new-fixture');
  await screen.findByText('В этой группе пока нет дел');
  await act(async () => {
    finish(Response.json({ error: 'Unauthorized' }, { status: 401 }));
  });
  expect(screen.getByRole('button', { name: 'Выйти' })).toBeTruthy();
});
it('double POST submits once; changing group discards the old draft and dialog', async () => {
  let finish!: (response: Response) => void;
  let posts = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      if (url === '/api/author/') return Response.json({ login: 'test', fullName: 'Test' });
      if (init.method === 'POST') {
        ++posts;
        return new Promise<Response>((resolve) => {
          finish = resolve;
        });
      }
      return Response.json(url.includes('runId=manual') ? [task] : []);
    })
  );
  render(
    <AppProviders>
      <App />
    </AppProviders>
  );
  const user = await login();
  await screen.findByText('Old response');
  await user.click(screen.getByRole('button', { name: 'Удалить: Old response' }));
  await user.type(screen.getByLabelText('Новое дело'), 'Old draft');
  const form = screen.getByLabelText('Новое дело').closest('form');
  if (!form) throw new Error('Missing create form');
  fireEvent.submit(form);
  fireEvent.submit(form);
  await waitFor(() => expect(posts).toBe(1));
  await user.clear(screen.getByLabelText('Группа задач (runId)'));
  await user.type(screen.getByLabelText('Группа задач (runId)'), 'new');
  await user.click(screen.getByRole('button', { name: 'Применить' }));
  await screen.findByText('В этой группе пока нет дел');
  await act(async () => {
    finish(Response.json(task, { status: 201 }));
  });
  expect(screen.queryByRole('dialog')).toBeNull();
  expect((screen.getByLabelText('Новое дело') as HTMLInputElement).value).toBe('');
  expect(screen.queryByText('Old response')).toBeNull();
  expect(posts).toBe(1);
});
