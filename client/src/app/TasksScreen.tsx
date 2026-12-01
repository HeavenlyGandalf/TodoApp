import { Alert, Button, Card, Typography } from 'antd';
import { useState } from 'react';
import type { Author, Task } from '@todo/contracts';
import { useTasks } from '../features/tasks/model/useTasks';
import type { TaskSession } from '../features/tasks/model/useTasks';
import { selectTasks } from '../features/tasks/model/taskFilters';
import type { TaskFilter } from '../features/tasks/model/taskFilters';
import { RunIdInput } from '../features/tasks/ui/RunIdInput';
import { TaskCreateForm } from '../features/tasks/ui/TaskCreateForm';
import { TaskList } from '../features/tasks/ui/TaskList';
import { TaskEditModal } from '../features/tasks/ui/TaskEditModal';
import { TaskDeleteModal } from '../features/tasks/ui/TaskDeleteModal';
import { TaskFilters } from '../features/tasks/ui/TaskFilters';
import { TaskStatistics } from '../features/tasks/ui/TaskStatistics';
interface Props {
  session: TaskSession;
  author: Author;
  onLogout(): void;
  onUnauthorized(id: number): void;
}
export function TasksScreen({ session, author, onLogout, onUnauthorized }: Props) {
  const [runId, setRunId] = useState('manual');
  return (
    <div className="task-workspace">
      <div className="workspace-toolbar">
        <div className="author-block">
          <span className="avatar" aria-hidden="true">
            {author.fullName.trim().charAt(0)}
          </span>
          <Typography.Text>
            {author.login} — {author.fullName}
          </Typography.Text>
        </div>
        <Button className="logout-button" type="text" onClick={onLogout}>
          Выйти <span aria-hidden="true">↗</span>
        </Button>
      </div>
      <div className="group-panel">
        <div>
          <span className="eyebrow">РАБОЧЕЕ ПРОСТРАНСТВО</span>
          <h2>
            Мои дела <span className="group-badge">{runId}</span>
          </h2>
        </div>
        <RunIdInput value={runId} onApply={setRunId} />
      </div>
      <TaskGroup key={runId} session={session} runId={runId} onUnauthorized={onUnauthorized} />
    </div>
  );
}
function TaskGroup({
  session,
  runId,
  onUnauthorized,
}: {
  session: TaskSession;
  runId: string;
  onUnauthorized(id: number): void;
}) {
  const model = useTasks(session, runId, onUnauthorized);
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  return (
    <div className="task-group">
      {model.error && <Alert type="error" role="alert" title={model.error} />}
      {success && <Alert type="success" role="status" title={success} />}
      <TaskStatistics tasks={model.tasks} />
      <Card
        className="create-card"
        title={
          <span>
            Создать дело <span className="card-hint">Начните с одного небольшого шага</span>
          </span>
        }
      >
        <TaskCreateForm
          onCreate={async (title) => {
            setSuccess(null);
            const ok = await model.createTask(title);
            if (ok) setSuccess('Дело создано');
            return ok;
          }}
        />
      </Card>
      <div className="list-toolbar">
        <TaskFilters value={filter} onChange={setFilter} />
        <Button
          className="refresh-button"
          type="text"
          disabled={model.loading || model.pending.length > 0}
          onClick={() => {
            setSuccess(null);
            void model.refresh();
          }}
        >
          <span aria-hidden="true">↻</span> Обновить
        </Button>
      </div>
      <TaskList
        tasks={selectTasks(model.tasks, filter)}
        loading={model.loading}
        pending={model.pending}
        onEdit={setEditing}
        onDelete={setDeleting}
        onToggle={(id, done) => {
          setSuccess(null);
          void model.updateTask(id, { done }).then((ok) => {
            if (ok) setSuccess('Дело обновлено');
          });
        }}
      />
      <TaskEditModal
        task={editing}
        onCancel={() => setEditing(null)}
        onSave={async (id, body) => {
          setSuccess(null);
          const ok = await model.updateTask(id, body);
          if (ok) setSuccess('Дело обновлено');
          return ok;
        }}
      />
      <TaskDeleteModal
        task={deleting}
        onCancel={() => setDeleting(null)}
        onDelete={async (id) => {
          setSuccess(null);
          const ok = await model.deleteTask(id);
          if (ok) setSuccess('Дело удалено');
          return ok;
        }}
      />
    </div>
  );
}
