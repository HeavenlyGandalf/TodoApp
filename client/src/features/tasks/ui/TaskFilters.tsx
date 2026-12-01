import { Radio } from 'antd';
import type { TaskFilter } from '../model/taskFilters';
export function TaskFilters({
  value,
  onChange,
}: {
  value: TaskFilter;
  onChange(value: TaskFilter): void;
}) {
  return (
    <Radio.Group
      className="task-filters"
      aria-label="Фильтр дел"
      value={value}
      onChange={(event) => {
        const next: unknown = event.target.value;
        if (next === 'all' || next === 'active' || next === 'completed') onChange(next);
      }}
      options={[
        { label: 'Все', value: 'all' },
        { label: 'Активные', value: 'active' },
        { label: 'Выполненные', value: 'completed' },
      ]}
    />
  );
}
