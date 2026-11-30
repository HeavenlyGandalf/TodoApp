import { createServer, type RequestListener, type Server } from 'node:http';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Pool } from 'pg';
import { loadEnv } from './config/env.js';
import { bootstrap } from './bootstrap.js';

export type {
  Task,
  CreateTaskRequest,
  UpdateTaskRequest,
  Author,
  ApiErrorResponse,
} from '@todo/contracts';

export interface RunningServer {
  server: Server;
  shutdown(): Promise<void>;
}

export async function startServer(
  listener: RequestListener,
  pool: Pick<Pool, 'end'>,
  port: number,
  shutdownTimeoutMs = 10_000
): Promise<RunningServer> {
  const server = createServer(listener);
  let closing: Promise<void> | undefined;
  const shutdown = (): Promise<void> => {
    if (closing) return closing;
    let timer: ReturnType<typeof setTimeout>;
    const deadline = new Promise<never>((_resolve, reject) => {
      timer = setTimeout(() => {
        server.closeAllConnections();
        reject(new Error('Shutdown timed out'));
      }, shutdownTimeoutMs);
    });
    const cleanup = (async () => {
      try {
        await new Promise<void>((resolveClose, rejectClose) => {
          server.close((error) => {
            if (error && !('code' in error && error.code === 'ERR_SERVER_NOT_RUNNING'))
              rejectClose(error);
            else resolveClose();
          });
          server.closeIdleConnections();
        });
      } finally {
        await pool.end();
      }
    })();
    closing = Promise.race([cleanup, deadline]).finally(() => clearTimeout(timer));
    return closing;
  };

  try {
    await new Promise<void>((resolveListen, rejectListen) => {
      server.once('error', rejectListen);
      server.listen(port, () => {
        server.off('error', rejectListen);
        resolveListen();
      });
    });
  } catch (error) {
    try {
      await shutdown();
    } catch {
      throw new Error('Server startup cleanup failed');
    }
    throw error;
  }
  return { server, shutdown };
}

export function installShutdownHandlers(
  running: RunningServer,
  signals: {
    on(event: 'SIGTERM' | 'SIGINT', listener: () => void): unknown;
    off(event: 'SIGTERM' | 'SIGINT', listener: () => void): unknown;
  } = process,
  onFailure: () => void = () => process.exit(1)
): () => void {
  let stopping = false;
  const dispose = () => {
    signals.off('SIGTERM', stop);
    signals.off('SIGINT', stop);
  };
  const stop = () => {
    if (stopping) return;
    stopping = true;
    void running.shutdown().then(dispose, () => {
      dispose();
      console.error('Server shutdown failed');
      onFailure();
    });
  };
  signals.on('SIGTERM', stop);
  signals.on('SIGINT', stop);
  return dispose;
}

export async function main(): Promise<void> {
  const config = loadEnv();
  const { app, pool } = bootstrap(config);
  const running = await startServer(app, pool, config.PORT);
  installShutdownHandlers(running);
  console.info('Server listening');
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  void main().catch(() => {
    console.error('Server startup failed');
    process.exitCode = 1;
  });
}
