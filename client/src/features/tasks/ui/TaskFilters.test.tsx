import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { TaskFilters } from './TaskFilters';
import { TaskStatistics } from './TaskStatistics';
import { selectTasks } from '../model/taskFilters';
const task = {
  id: 'id',
  title: 'Task',
  ownerLogin: 'test',
  runId: 'manual',
  done: false,
  createdAt: '2026-01-01T00:00:00.000Z',
};
it('derives filters and counts from current tasks, including empty input', async () => {
  const tasks = [task, { ...task, id: 'done', done: true }];
  expect(selectTasks(tasks, 'all')).toEqual(tasks);
  expect(selectTasks(tasks, 'active')).toEqual([task]);
  expect(selectTasks(tasks, 'completed')).toEqual([tasks[1]]);
  expect(selectTasks([], 'active')).toEqual([]);
  const { rerender } = render(<TaskStatistics tasks={tasks} />);
  expect(screen.getByRole('status').textContent).toContain(
    'Всего: 2. Активных: 1. Выполненных: 1.'
  );
  rerender(<TaskStatistics tasks={[]} />);
  expect(screen.getByRole('status').textContent).toContain(
    'Всего: 0. Активных: 0. Выполненных: 0.'
  );
});
it('changes only filter via callback', async () => {
  const change = vi.fn();
  render(<TaskFilters value="all" onChange={change} />);
  await userEvent.setup().click(screen.getByRole('radio', { name: 'Активные' }));
  expect(change).toHaveBeenCalledExactlyOnceWith('active');
});
