// Task row from database (snake_case)
export interface TaskRow {
  id: string;
  owner_login: string;
  title: string;
  done: boolean;
  run_id: string;
  created_at: Date;
}
