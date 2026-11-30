import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { TaskEditModal } from './TaskEditModal';
const task = {
  id: 'id',
  title: 'Task',
  ownerLogin: 'test',
  runId: 'manual',
  done: true,
  createdAt: '2026-01-01T00:00:00.000Z',
};
it('keeps edited values after failure; saves false and closes only after success', async () => {
  const save = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true),
    cancel = vi.fn();
  render(<TaskEditModal task={task} onSave={save} onCancel={cancel} />);
  const user = userEvent.setup();
  const input = screen.getByLabelText('Название дела') as HTMLInputElement;
  await user.clear(input);
  await user.type(input, ' Edited ');
  await user.click(screen.getByRole('checkbox', { name: 'Выполнено' }));
  await user.click(screen.getByRole('button', { name: 'Сохранить' }));
  await screen.findByRole('alert');
  expect(input.value).toBe(' Edited ');
  expect((screen.getByRole('checkbox') as HTMLInputElement).checked).toBe(false);
  expect(save).toHaveBeenCalledWith('id', { title: 'Edited', done: false });
  expect(cancel).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Сохранить' }));
  await waitFor(() => expect(cancel).toHaveBeenCalledTimes(1));
});
it('cancel sends nothing and reopening resets draft; invalid input cannot submit', async () => {
  const save = vi.fn(),
    cancel = vi.fn();
  const { rerender } = render(<TaskEditModal task={task} onSave={save} onCancel={cancel} />);
  const user = userEvent.setup();
  await user.clear(screen.getByLabelText('Название дела'));
  await user.keyboard('{Enter}');
  expect(save).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Отмена' }));
  expect(cancel).toHaveBeenCalledTimes(1);
  rerender(<TaskEditModal task={null} onSave={save} onCancel={cancel} />);
  rerender(
    <TaskEditModal task={{ ...task, title: 'Server title' }} onSave={save} onCancel={cancel} />
  );
  expect((screen.getByLabelText('Название дела') as HTMLInputElement).value).toBe('Server title');
});
it('blocks duplicate submits; late success of previous task cannot close new editor', async () => {
  let resolve!: (value: boolean) => void;
  const save = vi.fn().mockReturnValue(
      new Promise<boolean>((r) => {
        resolve = r;
      })
    ),
    cancel = vi.fn();
  const { rerender } = render(<TaskEditModal task={task} onSave={save} onCancel={cancel} />);
  const user = userEvent.setup();
  await user.click(screen.getByRole('button', { name: 'Сохранить' }));
  await user.click(screen.getByRole('button', { name: 'Сохранить' }));
  expect(save).toHaveBeenCalledTimes(1);
  expect((screen.getByRole('button', { name: 'Отмена' }) as HTMLButtonElement).disabled).toBe(true);
  rerender(<TaskEditModal task={{ ...task, id: 'new' }} onSave={save} onCancel={cancel} />);
  resolve(true);
  await waitFor(() =>
    expect((screen.getByLabelText('Название дела') as HTMLInputElement).disabled).toBe(false)
  );
  expect(cancel).not.toHaveBeenCalled();
});
