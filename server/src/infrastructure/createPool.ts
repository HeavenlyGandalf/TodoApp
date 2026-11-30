import { Pool, PoolClient } from 'pg';

// Minimum and maximum pool sizes
const MIN_POOL_SIZE = 2;
const MAX_POOL_SIZE = 20;

// Default connection timeout in milliseconds
const CONNECTION_TIMEOUT = 5000;

// Idle timeout in milliseconds before a connection is released
const IDLE_TIMEOUT = 30000;

export function createPool(config: { url: string; ssl: boolean }): Pool {
  const { url, ssl } = config;

  const pool = new Pool({
    connectionString: url,
    ssl,
    min: MIN_POOL_SIZE,
    max: MAX_POOL_SIZE,
    connectionTimeoutMillis: CONNECTION_TIMEOUT,
    idleTimeoutMillis: IDLE_TIMEOUT,
  });

  // Log pool events for monitoring
  pool.on('connect', () => {
    // eslint-disable-next-line no-console
    console.log('Pool connection established');
  });

  pool.on('acquire', () => {
    // eslint-disable-next-line no-console
    console.log('Pool connection acquired');
  });

  pool.on('release', () => {
    // eslint-disable-next-line no-console
    console.log('Pool connection released');
  });

  pool.on('error', (error: Error) => {
    // eslint-disable-next-line no-console
    console.error('Pool background connection failed', { name: error.name });
  });

  return pool;
}

export type { PoolClient };
