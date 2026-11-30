import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { TaskDeleteModal } from './TaskDeleteModal';
const task = {
  id: 'id',
  title: 'Task',
  ownerLogin: 'test',
  runId: 'manual',
  done: false,
  createdAt: '2026-01-01T00:00:00.000Z',
};
it('cancel never deletes; error stays open; success closes', async () => {
  const remove = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true),
    cancel = vi.fn();
  render(<TaskDeleteModal task={task} onDelete={remove} onCancel={cancel} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Отмена' }));
  expect(remove).not.toHaveBeenCalled();
  expect(cancel).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button', { name: 'Подтвердить удаление' }));
  await screen.findByRole('alert');
  expect(cancel).toHaveBeenCalledTimes(1);
  await user.click(screen.getByRole('button', { name: 'Подтвердить удаление' }));
  await waitFor(() => expect(cancel).toHaveBeenCalledTimes(2));
  expect(remove).toHaveBeenCalledWith('id');
});
it('locks repeated confirm and cancel; late result cannot close another task', async () => {
  let resolve!: (value: boolean) => void;
  const remove = vi.fn().mockReturnValue(
      new Promise<boolean>((r) => {
        resolve = r;
      })
    ),
    cancel = vi.fn();
  const { rerender } = render(<TaskDeleteModal task={task} onDelete={remove} onCancel={cancel} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Подтвердить удаление' }));
  await user.click(screen.getByRole('button', { name: 'Подтвердить удаление' }));
  expect(remove).toHaveBeenCalledTimes(1);
  expect((screen.getByRole('button', { name: 'Отмена' }) as HTMLButtonElement).disabled).toBe(true);
  rerender(<TaskDeleteModal task={{ ...task, id: 'new' }} onDelete={remove} onCancel={cancel} />);
  resolve(true);
  await waitFor(() =>
    expect((screen.getByRole('button', { name: 'Отмена' }) as HTMLButtonElement).disabled).toBe(
      false
    )
  );
  expect(cancel).not.toHaveBeenCalled();
});
