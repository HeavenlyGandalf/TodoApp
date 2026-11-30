import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import { RunIdInput } from './RunIdInput';
it('keeps draft separate; only applies a valid explicitly submitted runId', async () => {
  const apply = vi.fn();
  render(<RunIdInput value="manual" onApply={apply} />);
  const user = userEvent.setup();
  const input = screen.getByLabelText('Группа задач (runId)');
  await user.clear(input);
  await user.type(input, 'invalid !');
  await user.keyboard('{Enter}');
  expect(apply).not.toHaveBeenCalled();
  await user.clear(input);
  await user.type(input, 'next_1');
  expect(apply).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Применить' }));
  expect(apply).toHaveBeenCalledExactlyOnceWith('next_1');
});
it('reflects externally applied group and does not submit unchanged/disabled input', async () => {
  const apply = vi.fn();
  const { rerender } = render(<RunIdInput value="manual" onApply={apply} />);
  const user = userEvent.setup();
  await user.keyboard('{Enter}');
  expect(apply).not.toHaveBeenCalled();
  rerender(<RunIdInput value="new" onApply={apply} disabled />);
  expect((screen.getByLabelText('Группа задач (runId)') as HTMLInputElement).value).toBe('new');
  expect((screen.getByRole('button', { name: 'Применить' }) as HTMLButtonElement).disabled).toBe(
    true
  );
});
