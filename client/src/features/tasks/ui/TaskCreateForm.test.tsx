import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { TaskCreateForm } from './TaskCreateForm';
it('preserves title on failure, trims submit and clears only after success', async () => {
  const create = vi.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  render(<TaskCreateForm onCreate={create} />);
  const user = userEvent.setup();
  const input = screen.getByLabelText('Новое дело') as HTMLInputElement;
  await user.type(input, '  Title  ');
  await user.click(screen.getByRole('button', { name: 'Добавить' }));
  await screen.findByRole('alert');
  expect(input.value).toBe('  Title  ');
  expect(create).toHaveBeenCalledWith('Title');
  await user.click(screen.getByRole('button', { name: 'Добавить' }));
  await waitFor(() => expect(input.value).toBe(''));
});
it('blocks invalid title and duplicate submit while pending', async () => {
  let resolve!: (value: boolean) => void;
  const create = vi.fn().mockReturnValue(
    new Promise<boolean>((r) => {
      resolve = r;
    })
  );
  render(<TaskCreateForm onCreate={create} />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText('Новое дело'), '   ');
  await user.keyboard('{Enter}');
  expect(create).not.toHaveBeenCalled();
  await user.clear(screen.getByLabelText('Новое дело'));
  await user.type(screen.getByLabelText('Новое дело'), 'Task');
  await user.click(screen.getByRole('button', { name: 'Добавить' }));
  await user.click(screen.getByRole('button', { name: 'Добавить' }));
  expect(create).toHaveBeenCalledTimes(1);
  resolve(false);
  await screen.findByRole('alert');
  expect((screen.getByLabelText('Новое дело') as HTMLInputElement).value).toBe('Task');
});
