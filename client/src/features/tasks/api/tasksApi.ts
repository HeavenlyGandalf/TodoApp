import type { Task, CreateTaskRequest, UpdateTaskRequest } from '@todo/contracts';
import { apiClient } from '../../../shared/api/apiClient';
export interface RequestContext {
  token: string;
  signal?: AbortSignal;
}
const item = (id: string) => `/api/tasks/${encodeURIComponent(id)}/`;
export const tasksApi = {
  list: (runId: string, context: RequestContext): Promise<Task[]> =>
    apiClient(`/api/tasks/?${new URLSearchParams({ runId })}`, context),
  get: (id: string, context: RequestContext): Promise<Task> => apiClient(item(id), context),
  create: (body: CreateTaskRequest, context: RequestContext): Promise<Task> =>
    apiClient('/api/tasks/', { ...context, method: 'POST', body }),
  update: (id: string, body: UpdateTaskRequest, context: RequestContext): Promise<Task> =>
    apiClient(item(id), { ...context, method: 'PATCH', body }),
  delete: (id: string, context: RequestContext): Promise<void> =>
    apiClient(item(id), { ...context, method: 'DELETE' }),
};
