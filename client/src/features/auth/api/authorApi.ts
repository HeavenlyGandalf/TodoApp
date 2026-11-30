import type { Author } from '@todo/contracts';
import { apiClient } from '../../../shared/api/apiClient';
export function getAuthor(token: string, signal?: AbortSignal): Promise<Author> {
  return apiClient<Author>('/api/author/', { token, signal });
}
