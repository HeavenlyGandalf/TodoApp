import { Button, Checkbox, Space, Typography } from 'antd';
import type { Task } from '@todo/contracts';
import styles from './TaskItem.module.css';
export interface TaskActions {
  onToggle(id: string, done: boolean): void;
  onEdit(task: Task): void;
  onDelete(task: Task): void;
}
export function TaskItem({
  task,
  pending = false,
  onToggle,
  onEdit,
  onDelete,
}: { task: Task; pending?: boolean } & TaskActions) {
  return (
    <li className={`${styles.item} ${task.done ? styles.completed : ''}`} aria-busy={pending}>
      <div className={styles.details}>
        <Checkbox
          checked={task.done}
          disabled={pending}
          aria-label={`Выполнено: ${task.title}`}
          onChange={(event) => onToggle(task.id, event.target.checked)}
        />
        <div className={styles.text}>
          <Typography.Text delete={task.done}>{task.title}</Typography.Text>
          <br />
          <Typography.Text type="secondary">
            <time dateTime={task.createdAt}>
              {new Intl.DateTimeFormat('ru-RU', { dateStyle: 'short', timeStyle: 'short' }).format(
                new Date(task.createdAt)
              )}
            </time>
          </Typography.Text>
        </div>
      </div>
      <Space wrap>
        <Button
          type="text"
          disabled={pending}
          aria-label={`Изменить: ${task.title}`}
          onClick={() => onEdit(task)}
        >
          Изменить
        </Button>
        <Button
          danger
          type="text"
          disabled={pending}
          aria-label={`Удалить: ${task.title}`}
          onClick={() => onDelete(task)}
        >
          Удалить
        </Button>
      </Space>
    </li>
  );
}
