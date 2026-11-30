import type { Task } from '@todo/contracts';
export type TaskFilter = 'all' | 'active' | 'completed';
export function selectTasks(tasks: readonly Task[], filter: TaskFilter) {
  return tasks.filter((task) => filter === 'all' || task.done === (filter === 'completed'));
}
export function countTasks(tasks: readonly Task[]) {
  const completed = tasks.filter((task) => task.done).length;
  return { total: tasks.length, active: tasks.length - completed, completed };
}
