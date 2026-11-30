import { Empty, Spin } from 'antd';
import type { Task } from '@todo/contracts';
import { TaskItem } from './TaskItem';
import type { TaskActions } from './TaskItem';
import styles from './TaskItem.module.css';
export function TaskList({
  tasks,
  pending = [],
  loading = false,
  ...actions
}: { tasks: Task[]; pending?: readonly string[]; loading?: boolean } & TaskActions) {
  return (
    <section aria-label="Список дел" aria-busy={loading}>
      {loading && (
        <div role="status" aria-label="Загрузка задач">
          <Spin />
        </div>
      )}
      {!loading && tasks.length === 0 && <Empty description="В этой группе пока нет дел" />}
      <ul className={styles.list}>
        {tasks.map((task) => (
          <TaskItem key={task.id} task={task} pending={pending.includes(task.id)} {...actions} />
        ))}
      </ul>
    </section>
  );
}
