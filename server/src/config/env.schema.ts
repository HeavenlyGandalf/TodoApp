import { z } from 'zod';

// Environment variable schema with Zod validation
// All required fields are explicitly marked
// Booleans are parsed explicitly (not via coerce) to avoid security issues

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z
    .string()
    .refine((val) => /^\d+$/.test(val) && Number(val) >= 1 && Number(val) <= 65535, {
      message: 'PORT must be a valid TCP port number (1-65535)',
    })
    .transform((val) => Number(val)),
  MOODLE_LOGIN: z.string().min(1),
  MOODLE_FULL_NAME: z.string().min(1),
  API_TOKEN: z.string().min(1),
  DATABASE_URL: z.string().url(),
  DATABASE_SSL: z
    .string()
    .refine((val) => val === 'true' || val === 'false', {
      message: 'DATABASE_SSL must be "true" or "false"',
    })
    .transform((val) => val === 'true'),
  PUBLIC_URL: z.string().url().optional(),
});

// Type-safe environment variables
export type EnvConfig = z.infer<typeof envSchema>;
