import { Alert, Button, Checkbox, Input, Modal, Space } from 'antd';
import { useEffect, useId, useRef, useState } from 'react';
import type { Task, UpdateTaskRequest } from '@todo/contracts';
import { isValidTitle } from '../validation/taskValidation';
import { errorMessage } from '../../../shared/api/ApiError';
interface Props {
  task: Task | null;
  onSave(id: string, body: UpdateTaskRequest): Promise<boolean>;
  onCancel(): void;
}
export function TaskEditModal({ task, ...props }: Props) {
  return task ? <EditForm key={task.id} task={task} {...props} /> : null;
}
function EditForm({ task, onSave, onCancel }: Omit<Props, 'task'> & { task: Task }) {
  const [title, setTitle] = useState(task.title),
    [done, setDone] = useState(task.done),
    [pending, setPending] = useState(false),
    [error, setError] = useState<string | null>(null);
  const lock = useRef(false),
    mounted = useRef(true);
  const id = useId();
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  return (
    <Modal
      open
      title="Изменить дело"
      footer={null}
      closable={!pending}
      keyboard={!pending}
      mask={{ closable: !pending }}
      onCancel={() => {
        if (!lock.current) onCancel();
      }}
    >
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          if (lock.current) return;
          if (!isValidTitle(title)) {
            setError('Введите название от 1 до 200 символов');
            return;
          }
          lock.current = true;
          setPending(true);
          setError(null);
          try {
            const success = await onSave(task.id, { title: title.trim(), done });
            if (mounted.current) {
              if (success) onCancel();
              else setError('Изменения не сохранены. Проверьте список и повторите.');
            }
          } catch (failure) {
            if (mounted.current) setError(errorMessage(failure));
          } finally {
            lock.current = false;
            if (mounted.current) setPending(false);
          }
        }}
      >
        <Space orientation="vertical" style={{ width: '100%' }}>
          <label htmlFor={id}>Название дела</label>
          <Input
            autoFocus
            id={id}
            value={title}
            disabled={pending}
            onChange={(event) => setTitle(event.target.value)}
          />
          <Checkbox
            checked={done}
            disabled={pending}
            onChange={(event) => setDone(event.target.checked)}
          >
            Выполнено
          </Checkbox>
          {error && <Alert type="error" title={error} role="alert" />}
          <Space>
            <Button onClick={onCancel} disabled={pending}>
              Отмена
            </Button>
            <Button
              aria-label="Сохранить"
              type="primary"
              htmlType="submit"
              loading={pending}
              disabled={!isValidTitle(title)}
            >
              Сохранить
            </Button>
          </Space>
        </Space>
      </form>
    </Modal>
  );
}
