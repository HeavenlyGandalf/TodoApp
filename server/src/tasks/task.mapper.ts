import { TaskRow } from './task.types.js';
import { Task } from '@todo/contracts';

// Mapper: converts database row (TaskRow) to API DTO (Task)
export function toTaskDto(row: TaskRow): Task {
  return {
    id: row.id,
    ownerLogin: row.owner_login,
    title: row.title,
    done: row.done,
    runId: row.run_id,
    createdAt: row.created_at.toISOString(),
  };
}
