import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Task, UpdateTaskRequest } from '@todo/contracts';
import { tasksApi } from '../api/tasksApi';
import { isValidRunId } from '../validation/taskValidation';
import { ApiError, errorMessage, isAbort } from '../../../shared/api/ApiError';
export interface TaskSession {
  id: number;
  token: string;
  signal: AbortSignal;
}
interface Scope {
  alive: boolean;
  generation: number;
  read: AbortController | null;
  lifecycle: number;
  pending: Set<string>;
  mutations: Set<AbortController>;
}
interface State {
  scope: Scope;
  tasks: Task[];
  loading: boolean;
  pending: string[];
  error: string | null;
}
export function useTasks(
  session: TaskSession,
  runId = 'manual',
  onUnauthorized: (id: number) => void = () => undefined
) {
  const unauthorized = useRef(onUnauthorized);
  unauthorized.current = onUnauthorized;
  const scope = useMemo<Scope>(
    () => ({
      alive: false,
      generation: 0,
      read: null,
      lifecycle: 0,
      pending: new Set(),
      mutations: new Set(),
    }),
    [session.id, session.token, session.signal, runId]
  );
  const empty = useCallback(
    (): State => ({ scope, tasks: [], loading: false, pending: [], error: null }),
    [scope]
  );
  const [state, setState] = useState<State>(empty);
  const refresh = useCallback(
    async (preserveError = false) => {
      if (!scope.alive || session.signal.aborted || scope.pending.size) return;
      const generation = ++scope.generation;
      scope.read?.abort();
      const controller = new AbortController();
      scope.read = controller;
      if (!isValidRunId(runId)) {
        setState({ ...empty(), error: 'Некорректный runId' });
        return;
      }
      setState((previous) => ({
        ...(previous.scope === scope ? previous : empty()),
        loading: true,
        error: preserveError && previous.scope === scope ? previous.error : null,
      }));
      try {
        const tasks = await tasksApi.list(runId, {
          token: session.token,
          signal: controller.signal,
        });
        if (scope.alive && !session.signal.aborted && generation === scope.generation)
          setState((previous) => ({
            scope,
            tasks,
            loading: false,
            pending: [],
            error: preserveError && previous.scope === scope ? previous.error : null,
          }));
      } catch (error) {
        if (
          !scope.alive ||
          session.signal.aborted ||
          generation !== scope.generation ||
          isAbort(error)
        )
          return;
        if (error instanceof ApiError && error.status === 401) unauthorized.current(session.id);
        setState((previous) => ({
          ...(previous.scope === scope ? previous : empty()),
          loading: false,
          error: errorMessage(error),
        }));
      }
    },
    [scope, session.token, session.id, session.signal, runId, empty]
  );
  useEffect(() => {
    scope.alive = true;
    ++scope.lifecycle;
    void refresh();
    const abort = () => {
      scope.alive = false;
      ++scope.lifecycle;
      for (const controller of scope.mutations) controller.abort();
      scope.mutations.clear();
      scope.pending.clear();
      ++scope.generation;
      scope.read?.abort();
      setState(empty());
    };
    session.signal.addEventListener('abort', abort, { once: true });
    return () => {
      scope.alive = false;
      ++scope.lifecycle;
      for (const controller of scope.mutations) controller.abort();
      scope.mutations.clear();
      scope.pending.clear();
      ++scope.generation;
      scope.read?.abort();
      session.signal.removeEventListener('abort', abort);
    };
  }, [scope, session.signal, refresh, empty]);
  const mutate = useCallback(
    async <T>(
      key: string,
      operation: (signal: AbortSignal) => Promise<T>,
      apply: (tasks: Task[], task: T) => Task[]
    ): Promise<boolean> => {
      if (!scope.alive || session.signal.aborted || scope.pending.has(key) || !isValidRunId(runId))
        return false;
      const lifecycle = scope.lifecycle;
      const valid = () => scope.alive && !session.signal.aborted && lifecycle === scope.lifecycle;
      const controller = new AbortController();
      scope.mutations.add(controller);
      scope.pending.add(key);
      ++scope.generation;
      scope.read?.abort();
      setState((previous) => ({
        ...(previous.scope === scope ? previous : empty()),
        loading: false,
        pending: [...scope.pending],
        error: null,
      }));
      let succeeded = false;
      try {
        const task = await operation(controller.signal);
        if (!valid()) return false;
        setState((previous) => ({
          ...(previous.scope === scope ? previous : empty()),
          tasks: apply(previous.scope === scope ? previous.tasks : [], task),
        }));
        succeeded = true;
      } catch (error) {
        if (valid() && !isAbort(error)) {
          if (error instanceof ApiError && error.status === 401) unauthorized.current(session.id);
          if (valid())
            setState((previous) => ({
              ...(previous.scope === scope ? previous : empty()),
              error: errorMessage(error),
            }));
        }
        return false;
      } finally {
        scope.mutations.delete(controller);
        if (valid()) {
          scope.pending.delete(key);
          setState((previous) => ({
            ...(previous.scope === scope ? previous : empty()),
            pending: [...scope.pending],
          }));
          await refresh(true);
        }
      }
      return succeeded && valid();
    },
    [scope, session.signal, session.id, runId, empty, refresh]
  );
  const createTask = useCallback(
    (title: string) =>
      mutate(
        'create',
        (signal) => tasksApi.create({ title, runId }, { token: session.token, signal }),
        (tasks, task) => [...tasks.filter((item) => item.id !== task.id), task]
      ),
    [mutate, runId, session.token]
  );
  const updateTask = useCallback(
    (id: string, body: UpdateTaskRequest) =>
      mutate(
        id,
        (signal) => tasksApi.update(id, body, { token: session.token, signal }),
        (tasks, task) => tasks.map((item) => (item.id === id ? task : item))
      ),
    [mutate, session.token]
  );
  const deleteTask = useCallback(
    (id: string) =>
      mutate(
        id,
        (signal) => tasksApi.delete(id, { token: session.token, signal }),
        (tasks) => tasks.filter((item) => item.id !== id)
      ),
    [mutate, session.token]
  );
  const visible = state.scope === scope ? state : empty();
  return {
    tasks: visible.tasks,
    loading: visible.loading,
    error: visible.error,
    pending: visible.pending,
    refresh,
    createTask,
    updateTask,
    deleteTask,
  };
}
