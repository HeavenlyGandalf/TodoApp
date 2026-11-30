import { ApiError, isAbort } from './ApiError';

export interface ApiOptions {
  token: string;
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  signal?: AbortSignal;
}
const message = (status: number) =>
  ({
    400: 'Проверьте введённые данные',
    401: 'Необходимо войти заново',
    404: 'Задача не найдена',
    413: 'Слишком большой запрос',
    503: 'Сервис временно недоступен',
  })[status] ?? 'Ошибка сервера';
export async function apiClient<T>(
  path: string,
  { token, method = 'GET', body, signal }: ApiOptions
): Promise<T> {
  if (!path.startsWith('/api/') || path.includes('\\'))
    throw new ApiError(0, 'Некорректный адрес API');
  try {
    const response = await fetch(path, {
      method,
      signal,
      cache: 'no-store',
      redirect: 'error',
      headers: {
        Authorization: `Bearer ${token}`,
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    if (!response.ok) throw new ApiError(response.status, message(response.status));
    if (response.status === 204) return undefined as T;
    if (!response.headers.get('content-type')?.includes('application/json'))
      throw new ApiError(502, 'Некорректный ответ сервера');
    try {
      return (await response.json()) as T;
    } catch (error) {
      if (isAbort(error)) throw error;
      throw new ApiError(502, 'Некорректный ответ сервера');
    }
  } catch (error) {
    if (isAbort(error) || error instanceof ApiError) throw error;
    throw new ApiError(0, 'Нет соединения с сервером. Обновите список перед повтором операции');
  }
}
