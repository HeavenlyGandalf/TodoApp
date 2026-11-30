import type { Task } from '@todo/contracts';
import { countTasks } from '../model/taskFilters';
export function TaskStatistics({ tasks }: { tasks: readonly Task[] }) {
  const counts = countTasks(tasks);
  return (
    <p role="status" aria-label="Статистика дел">
      Всего: {counts.total}. Активных: {counts.active}. Выполненных: {counts.completed}.
    </p>
  );
}
