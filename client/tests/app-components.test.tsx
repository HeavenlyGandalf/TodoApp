import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { App } from '../src/app/App';
import { AppProviders } from '../src/app/AppProviders';
it('shows loading/error, keeps failed draft and retries only after explicit action', async () => {
  let finish!: (value: Response) => void;
  let posts = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      if (url === '/api/author/') return Response.json({ login: 'test', fullName: 'Test' });
      if (init.method === 'POST') {
        ++posts;
        return Response.json({ error: 'Unavailable' }, { status: 503 });
      }
      if (!finish)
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
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Токен'), 'fixture');
  await user.click(screen.getByRole('button', { name: 'Войти' }));
  await screen.findByRole('status', { name: 'Загрузка задач' });
  finish(Response.json([]));
  await screen.findByText('В этой группе пока нет дел');
  await user.type(screen.getByLabelText('Новое дело'), 'Keep this draft');
  await user.click(screen.getByRole('button', { name: 'Добавить' }));
  await screen.findByText('Не удалось создать задачу. Проверьте список перед повтором.');
  expect((screen.getByLabelText('Новое дело') as HTMLInputElement).value).toBe('Keep this draft');
  expect(posts).toBe(1);
  await user.click(screen.getByRole('button', { name: 'Обновить' }));
  await waitFor(() => expect(screen.queryByRole('status', { name: 'Загрузка задач' })).toBeNull());
  expect(posts).toBe(1);
  await user.click(screen.getByRole('button', { name: 'Добавить' }));
  await waitFor(() => expect(posts).toBe(2));
});
it('filters current server tasks and derives statistics after refresh', async () => {
  let tasks = [false, true].map((done, i) => ({
    id: String(i),
    done,
    title: `Task ${i}`,
    runId: 'manual',
    ownerLogin: 'test',
    createdAt: '2026-01-01T00:00:00.000Z',
  }));
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      Response.json(url === '/api/author/' ? { login: 'test', fullName: 'Test' } : tasks)
    )
  );
  render(
    <AppProviders>
      <App />
    </AppProviders>
  );
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Токен'), 'fixture');
  await user.click(screen.getByRole('button', { name: 'Войти' }));
  await screen.findByRole('checkbox', { name: 'Выполнено: Task 0' });
  await user.click(screen.getByRole('radio', { name: 'Активные' }));
  expect(screen.queryByRole('checkbox', { name: 'Выполнено: Task 1' })).toBeNull();
  expect(screen.getByRole('status', { name: 'Статистика дел' }).textContent).toContain(
    'Всего: 2. Активных: 1. Выполненных: 1.'
  );
  tasks = [];
  await user.click(screen.getByRole('button', { name: 'Обновить' }));
  await screen.findByText('В этой группе пока нет дел');
  expect(screen.getByRole('status', { name: 'Статистика дел' }).textContent).toContain(
    'Всего: 0. Активных: 0. Выполненных: 0.'
  );
});
