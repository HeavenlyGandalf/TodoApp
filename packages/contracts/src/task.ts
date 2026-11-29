export interface Task {
  id: string;
  ownerLogin: string;
  title: string;
  done: boolean;
  runId: string;
  createdAt: string;
}

export interface CreateTaskRequest {
  title: string;
  runId: string;
}

export interface UpdateTaskRequest {
  title?: string;
  done?: boolean;
}
