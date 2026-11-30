import { Pool } from 'pg';
import type { QueryResultRow } from 'pg';
import { withDatabaseErrors } from '../shared/errors/databaseError.js';
import { toTaskDto } from './task.mapper.js';
import type { TaskRow } from './task.types.js';
import { UpdateTaskRequest } from '@todo/contracts';
import { Task } from '@todo/contracts';

// Repository interface matching the architecture definition
export interface TaskRepository {
  create(task: Task): Promise<Task>;
  findAll(ownerLogin: string, runId: string): Promise<Task[]>;
  findById(ownerLogin: string, id: string): Promise<Task | null>;
  update(ownerLogin: string, id: string, data: UpdateTaskRequest): Promise<Task | null>;
  delete(ownerLogin: string, id: string): Promise<boolean>;
}

// PostgresTaskRepository implements TaskRepository using pg.Pool
export class PostgresTaskRepository implements TaskRepository {
  constructor(private pool: Pool) {}

  private query<Row extends QueryResultRow = QueryResultRow>(sql: string, values: unknown[]) {
    return withDatabaseErrors(() => this.pool.query<Row>(sql, values));
  }

  async create(task: Task): Promise<Task> {
    const result = await this.query<TaskRow>(
      `INSERT INTO tasks (id, owner_login, title, done, run_id, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id, owner_login, title, done, run_id, created_at`,
      [task.id, task.ownerLogin, task.title, task.done, task.runId, task.createdAt]
    );

    if (result.rows.length === 0) {
      throw new Error('Failed to create task');
    }

    const row = result.rows[0];
    return toTaskDto(row);
  }

  async findAll(ownerLogin: string, runId: string): Promise<Task[]> {
    const result = await this.query<TaskRow>(
      `SELECT id, owner_login, title, done, run_id, created_at
       FROM tasks
       WHERE owner_login = $1 AND run_id = $2
       ORDER BY created_at, id`,
      [ownerLogin, runId]
    );

    return result.rows.map(toTaskDto);
  }

  async findById(ownerLogin: string, id: string): Promise<Task | null> {
    const result = await this.query<TaskRow>(
      `SELECT id, owner_login, title, done, run_id, created_at
       FROM tasks
       WHERE id = $1 AND owner_login = $2`,
      [id, ownerLogin]
    );

    if (result.rows.length === 0) {
      return null;
    }

    return toTaskDto(result.rows[0]);
  }

  async update(ownerLogin: string, id: string, data: UpdateTaskRequest): Promise<Task | null> {
    // Build dynamic UPDATE query based on provided fields
    const fields: string[] = [];
    const values: (string | boolean)[] = [];
    let paramIndex = 1;

    if (data.title !== undefined) {
      fields.push(`title = $${paramIndex}`);
      values.push(data.title);
      paramIndex++;
    }

    if (data.done !== undefined) {
      fields.push(`done = $${paramIndex}`);
      values.push(data.done);
      paramIndex++;
    }

    if (fields.length === 0) {
      return null;
    }

    values.push(id);
    values.push(ownerLogin);

    const result = await this.query<TaskRow>(
      `UPDATE tasks
       SET ${fields.join(', ')}
       WHERE id = $${paramIndex} AND owner_login = $${paramIndex + 1}
       RETURNING id, owner_login, title, done, run_id, created_at`,
      values
    );

    if (result.rows.length === 0) {
      return null;
    }

    return toTaskDto(result.rows[0]);
  }

  async delete(ownerLogin: string, id: string): Promise<boolean> {
    const result = await this.query(`DELETE FROM tasks WHERE id = $1 AND owner_login = $2`, [
      id,
      ownerLogin,
    ]);

    return result.rowCount === 1;
  }
}
