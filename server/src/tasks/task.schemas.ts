import { z } from 'zod';

export const titleSchema = z
  .string()
  .trim()
  .refine((value) => !value.includes('\u0000'), 'Title must not contain NUL')
  .refine(
    (value) => [...value].length >= 1 && [...value].length <= 200,
    'Title must contain 1–200 Unicode code points'
  );

export const runIdSchema = z
  .string()
  .min(1)
  .max(64)
  .regex(/^[A-Za-z0-9_-]+$/);

export const createTaskSchema = z.object({ title: titleSchema, runId: runIdSchema }).strict();
export const updateTaskSchema = z
  .object({
    title: titleSchema.optional(),
    done: z.boolean().optional(),
  })
  .strict()
  .refine((value) => value.title !== undefined || value.done !== undefined, 'Empty patch');
export const taskIdSchema = z.string().uuid();
export const taskParamsSchema = z.object({ id: taskIdSchema }).strict();
export const taskListQuerySchema = z.object({ runId: runIdSchema }).strict();
