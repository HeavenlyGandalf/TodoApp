import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { TaskList } from './TaskList';
const task = {
  id: 'id',
  title: 'Task',
  ownerLogin: 'test',
  runId: 'manual',
  done: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};
it('renders task, false toggle and edit/delete callbacks without HTTP', async () => {
  const toggle = vi.fn(),
    edit = vi.fn(),
    remove = vi.fn(),
    fetcher = vi.fn();
  vi.stubGlobal('fetch', fetcher);
  render(<TaskList tasks={[task]} onToggle={toggle} onEdit={edit} onDelete={remove} />);
  const user = userEvent.setup();
  expect(
    (screen.getByRole('checkbox', { name: 'Выполнено: Task' }) as HTMLInputElement).checked
  ).toBe(true);
  await user.click(screen.getByRole('checkbox'));
  expect(toggle).toHaveBeenCalledExactlyOnceWith('id', false);
  await user.click(screen.getByRole('button', { name: 'Изменить: Task' }));
  expect(edit).toHaveBeenCalledExactlyOnceWith(task);
  await user.click(screen.getByRole('button', { name: 'Удалить: Task' }));
  expect(remove).toHaveBeenCalledExactlyOnceWith(task);
  expect(fetcher).not.toHaveBeenCalled();
});
it('disables all pending item actions; shows loading and empty state', async () => {
  const action = vi.fn();
  const { rerender } = render(
    <TaskList tasks={[task]} pending={['id']} onToggle={action} onEdit={action} onDelete={action} />
  );
  const user = userEvent.setup();
  expect((screen.getByRole('checkbox') as HTMLInputElement).disabled).toBe(true);
  await user.click(screen.getByRole('button', { name: 'Удалить: Task' }));
  expect(action).not.toHaveBeenCalled();
  rerender(<TaskList tasks={[]} loading onToggle={action} onEdit={action} onDelete={action} />);
  expect(screen.getByRole('status', { name: 'Загрузка задач' })).toBeTruthy();
  expect(screen.queryByText('В этой группе пока нет дел')).toBeNull();
  rerender(<TaskList tasks={[]} onToggle={action} onEdit={action} onDelete={action} />);
  expect(screen.getByText('В этой группе пока нет дел')).toBeTruthy();
});
