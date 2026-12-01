import type { Task } from '@todo/contracts';
import { countTasks } from '../model/taskFilters';
export function TaskStatistics({ tasks }: { tasks: readonly Task[] }) {
  const counts = countTasks(tasks);
  const percent = counts.total === 0 ? 0 : Math.round((counts.completed / counts.total) * 100);
  return (
    <section className="statistics" role="status" aria-label="Статистика дел">
      <span className="sr-only">
        Всего: {counts.total}. Активных: {counts.active}. Выполненных: {counts.completed}.
      </span>
      <div className="stat-cell" aria-hidden="true">
        <span>Всего дел</span>
        <strong>{String(counts.total).padStart(2, '0')}</strong>
        <span className="stat-caption">Всё под рукой</span>
      </div>
      <div className="stat-cell" aria-hidden="true">
        <span>
          <i className="status-dot" />В процессе
        </span>
        <strong>{String(counts.active).padStart(2, '0')}</strong>
        <span className="stat-caption">Каждый шаг имеет значение</span>
      </div>
      <div className="stat-cell stat-cell--progress" aria-hidden="true">
        <span>
          Уже сделано <b>{percent}%</b>
        </span>
        <strong>{String(counts.completed).padStart(2, '0')}</strong>
        <div className="progress-track">
          <span style={{ width: `${percent}%` }} />
        </div>
      </div>
    </section>
  );
}
