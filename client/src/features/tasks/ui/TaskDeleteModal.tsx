import { Alert, Modal } from 'antd';
import { useEffect, useRef, useState } from 'react';
import type { Task } from '@todo/contracts';
import { errorMessage } from '../../../shared/api/ApiError';
interface Props {
  task: Task | null;
  onDelete(id: string): Promise<boolean>;
  onCancel(): void;
}
export function TaskDeleteModal({ task, ...props }: Props) {
  return task ? <Confirmation key={task.id} task={task} {...props} /> : null;
}
function Confirmation({ task, onDelete, onCancel }: Omit<Props, 'task'> & { task: Task }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const cancel = () => {
    if (!lock.current) onCancel();
  };
  const confirm = async () => {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    setError(null);
    try {
      const success = await onDelete(task.id);
      if (mounted.current) {
        if (success) onCancel();
        else setError('Дело не удалено. Проверьте список и повторите.');
      }
    } catch (failure) {
      if (mounted.current) setError(errorMessage(failure));
    } finally {
      lock.current = false;
      if (mounted.current) setPending(false);
    }
  };
  return (
    <Modal
      open
      title="Удалить дело?"
      okText="Подтвердить удаление"
      cancelText="Отмена"
      okButtonProps={{ danger: true, 'aria-label': 'Подтвердить удаление' }}
      confirmLoading={pending}
      cancelButtonProps={{ disabled: pending }}
      closable={!pending}
      keyboard={!pending}
      mask={{ closable: !pending }}
      onCancel={cancel}
      onOk={() => void confirm()}
    >
      <p>{task.title}</p>
      {error && <Alert type="error" role="alert" title={error} />}
    </Modal>
  );
}
