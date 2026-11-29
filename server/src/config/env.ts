import { envSchema } from './env.schema.js';
import type { EnvConfig } from './env.schema.js';

export const loadEnv = (): EnvConfig => {
  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    throw new Error(
      'Invalid environment variables: ' + JSON.stringify(result.error.format(), null, 2)
    );
  }

  return result.data;
};

export type { EnvConfig };
