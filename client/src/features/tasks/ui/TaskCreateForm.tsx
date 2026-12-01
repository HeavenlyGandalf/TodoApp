import { Alert, Button, Input, Space } from 'antd';
import { useId, useRef, useState } from 'react';
import { isValidTitle } from '../validation/taskValidation';
import { errorMessage } from '../../../shared/api/ApiError';
export function TaskCreateForm({
  onCreate,
  disabled = false,
}: {
  onCreate(title: string): Promise<boolean>;
  disabled?: boolean;
}) {
  const [title, setTitle] = useState(''),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const id = useId();
  return (
    <form
      className="create-form"
      onSubmit={async (event) => {
        event.preventDefault();
        if (disabled || lock.current) return;
        if (!isValidTitle(title)) {
          setError('Введите название от 1 до 200 символов');
          return;
        }
        lock.current = true;
        setPending(true);
        setError(null);
        try {
          if (await onCreate(title.trim())) setTitle('');
          else setError('Не удалось создать задачу. Проверьте список перед повтором.');
        } catch (failure) {
          setError(errorMessage(failure));
        } finally {
          lock.current = false;
          setPending(false);
        }
      }}
    >
      <Space orientation="vertical" style={{ width: '100%' }}>
        <label htmlFor={id}>Новое дело</label>
        <Input
          id={id}
          placeholder="Что хочется сделать?"
          value={title}
          disabled={disabled || pending}
          onChange={(event) => setTitle(event.target.value)}
        />
        {error && <Alert title={error} type="error" role="alert" />}
        <Button
          aria-label="Добавить"
          type="primary"
          htmlType="submit"
          loading={pending}
          disabled={disabled || !isValidTitle(title)}
        >
          <span aria-hidden="true">＋</span> Добавить
        </Button>
      </Space>
    </form>
  );
}
