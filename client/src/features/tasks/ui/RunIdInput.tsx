import { Button, Input, Space, Typography } from 'antd';
import { useEffect, useId, useState } from 'react';
import { isValidRunId } from '../validation/taskValidation';
export function RunIdInput({
  value,
  onApply,
  disabled = false,
}: {
  value: string;
  onApply(value: string): void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const id = useId();
  useEffect(() => setDraft(value), [value]);
  const valid = isValidRunId(draft);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (valid && !disabled && draft !== value) onApply(draft);
      }}
    >
      <label htmlFor={id}>Группа задач (runId)</label>
      <Space.Compact style={{ width: '100%' }}>
        <Input
          id={id}
          value={draft}
          disabled={disabled}
          aria-invalid={!valid}
          aria-describedby={!valid ? `${id}-error` : undefined}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button htmlType="submit" disabled={disabled || !valid || draft === value}>
          Применить
        </Button>
      </Space.Compact>
      {!valid && (
        <Typography.Text id={`${id}-error`} type="danger" role="alert">
          Введите 1–64 символа: A–Z, a–z, 0–9, _ или -
        </Typography.Text>
      )}
    </form>
  );
}
