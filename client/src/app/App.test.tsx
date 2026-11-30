import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import type { Task } from '@todo/contracts';
import { App } from './App';
import { AppProviders } from './AppProviders';
it('login, manual group, create, edit, checkbox, cancel/confirm delete, refresh, logout', async () => {
  let tasks: Task[] = [];
  const requests: string[] = [];
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit) => {
      const method = init.method ?? 'GET';
      requests.push(`${method} ${url}`);
      if (url === '/api/author/')
        return Response.json({ login: 'student', fullName: 'Test Author' });
      if (method === 'POST') {
        tasks = [
          {
            ...JSON.parse(String(init.body)),
            id: 'id',
            ownerLogin: 'student',
            done: false,
            createdAt: '2026-01-01T00:00:00.000Z',
          },
        ];
        return Response.json(tasks[0], { status: 201 });
      }
      if (method === 'PATCH') {
        tasks = tasks.map((t) => ({ ...t, ...JSON.parse(String(init.body)) }));
        return Response.json(tasks[0]);
      }
      if (method === 'DELETE') {
        tasks = [];
        return new Response(null, { status: 204 });
      }
      return Response.json(tasks);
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
  await screen.findByText('student — Test Author');
  expect((screen.getByLabelText('Группа задач (runId)') as HTMLInputElement).value).toBe('manual');
  await screen.findByText('В этой группе пока нет дел');
  await user.type(screen.getByLabelText('Новое дело'), 'First');
  await user.click(screen.getByRole('button', { name: 'Добавить' }));
  await screen.findByRole('button', { name: 'Изменить: First' });
  await user.click(screen.getByRole('button', { name: 'Изменить: First' }));
  await user.clear(screen.getByLabelText('Название дела'));
  await user.type(screen.getByLabelText('Название дела'), 'Edited');
  await user.click(screen.getByRole('button', { name: 'Сохранить' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await user.click(screen.getByRole('checkbox', { name: 'Выполнено: Edited' }));
  await waitFor(() =>
    expect(
      (screen.getByRole('checkbox', { name: 'Выполнено: Edited' }) as HTMLInputElement).checked
    ).toBe(true)
  );
  await waitFor(() =>
    expect(
      (screen.getByRole('button', { name: 'Удалить: Edited' }) as HTMLButtonElement).disabled
    ).toBe(false)
  );
  await user.click(screen.getByRole('button', { name: 'Удалить: Edited' }));
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Отмена' }));
  expect(requests.filter((r) => r.startsWith('DELETE'))).toHaveLength(0);
  await user.click(screen.getByRole('button', { name: 'Удалить: Edited' }));
  await user.click(screen.getByRole('button', { name: 'Подтвердить удаление' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  await screen.findByText('В этой группе пока нет дел');
  expect(requests.filter((r) => r.startsWith('DELETE'))).toHaveLength(1);
  await user.click(screen.getByRole('button', { name: 'Обновить' }));
  await user.click(screen.getByRole('button', { name: 'Выйти' }));
  await screen.findByLabelText('Токен');
  expect(screen.queryByText('student — Test Author')).toBeNull();
});
