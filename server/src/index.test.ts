import { EventEmitter, once } from 'node:events';
import { get } from 'node:http';
import { expect, it, vi } from 'vitest';
import { installShutdownHandlers, startServer } from './index.js';

it('stops accepting requests, drains an active response, then closes pool once', async () => {
  const pool = { end: vi.fn().mockResolvedValue(undefined) };
  const entered = new EventEmitter();
  let finish: (() => void) | undefined;
  const running = await startServer(
    (_req, res) => {
      finish = () => {
        res.end('completed');
      };
      entered.emit('request');
    },
    pool,
    0
  );
  const address = running.server.address();
  if (!address || typeof address === 'string') throw new Error('Missing test listener');
  const received = new Promise<string>((resolve, reject) => {
    get({ hostname: '127.0.0.1', port: address.port, agent: false }, (res) => {
      let body = '';
      res.on('data', (chunk: Buffer) => {
        body += chunk.toString();
      });
      res.on('end', () => resolve(body));
    }).on('error', reject);
  });
  await once(entered, 'request');
  const closed = running.shutdown();
  expect(running.shutdown()).toBe(closed);
  expect(running.server.listening).toBe(false);
  expect(pool.end).not.toHaveBeenCalled();
  if (!finish) throw new Error('Request not received');
  finish();
  expect(await received).toBe('completed');
  await closed;
  expect(pool.end).toHaveBeenCalledTimes(1);
});

it('bounds shutdown even when pool.end never resolves', async () => {
  const pool = { end: vi.fn(() => new Promise<void>(() => {})) };
  const running = await startServer(
    (_req, res) => {
      res.end();
    },
    pool,
    0,
    30
  );
  await expect(running.shutdown()).rejects.toThrow('Shutdown timed out');
  expect(pool.end).toHaveBeenCalledTimes(1);
});

it('reports pool cleanup failures', async () => {
  const pool = { end: vi.fn().mockRejectedValue(new Error('private connection details')) };
  const running = await startServer(
    (_req, res) => {
      res.end();
    },
    pool,
    0
  );
  await expect(running.shutdown()).rejects.toThrow('private connection details');
});

it('releases pool if listen fails (EADDRINUSE)', async () => {
  const occupied = await startServer(
    (_req, res) => {
      res.end();
    },
    { end: async () => {} },
    0
  );
  const address = occupied.server.address();
  if (!address || typeof address === 'string') throw new Error('Missing test listener');
  const pool = { end: vi.fn().mockResolvedValue(undefined) };
  try {
    await expect(
      startServer(
        (_req, res) => {
          res.end();
        },
        pool,
        address.port
      )
    ).rejects.toMatchObject({ code: 'EADDRINUSE' });
    expect(pool.end).toHaveBeenCalledTimes(1);
  } finally {
    await occupied.shutdown();
  }
});

it.each(['SIGTERM', 'SIGINT'])(
  'handles %s and ignores repeated signals while draining',
  async (signal) => {
    const signals = new EventEmitter();
    let complete: (() => void) | undefined;
    const pool = {
      end: vi.fn(
        () =>
          new Promise<void>((resolve) => {
            complete = resolve;
          })
      ),
    };
    const running = await startServer(
      (_req, res) => {
        res.end();
      },
      pool,
      0
    );
    const shutdown = vi.spyOn(running, 'shutdown');
    const failure = vi.fn();
    const dispose = installShutdownHandlers(running, signals, failure);
    signals.emit(signal);
    signals.emit('SIGINT');
    signals.emit('SIGTERM');
    await vi.waitFor(() => expect(pool.end).toHaveBeenCalledTimes(1));
    expect(shutdown).toHaveBeenCalledTimes(1);
    if (!complete) throw new Error('Pool cleanup not called');
    complete();
    await vi.waitFor(() => expect(signals.listenerCount('SIGTERM')).toBe(0));
    expect(signals.listenerCount('SIGINT')).toBe(0);
    expect(failure).not.toHaveBeenCalled();
    dispose();
  }
);

it('signal shutdown failure emits only a fixed message and invokes failure handler', async () => {
  const signals = new EventEmitter();
  const running = await startServer(
    (_req, res) => {
      res.end();
    },
    {
      end: async () => {
        throw new Error('secret');
      },
    },
    0
  );
  const failure = vi.fn();
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    installShutdownHandlers(running, signals, failure);
    signals.emit('SIGTERM');
    await vi.waitFor(() => expect(failure).toHaveBeenCalledOnce());
    expect(log).toHaveBeenCalledWith('Server shutdown failed');
    expect(JSON.stringify(log.mock.calls)).not.toContain('secret');
  } finally {
    log.mockRestore();
  }
});

it('terminates a stuck active HTTP connection at the shutdown deadline', async () => {
  const entered = new EventEmitter();
  const pool = { end: vi.fn().mockResolvedValue(undefined) };
  const running = await startServer(
    () => {
      entered.emit('request');
    },
    pool,
    0,
    30
  );
  const address = running.server.address();
  if (!address || typeof address === 'string') throw new Error('Missing test listener');
  const disconnected = new Promise<Error>((resolve) => {
    get({ hostname: '127.0.0.1', port: address.port, agent: false }).on('error', resolve);
  });
  await once(entered, 'request');
  await expect(running.shutdown()).rejects.toThrow('Shutdown timed out');
  expect(await disconnected).toBeInstanceOf(Error);
  await vi.waitFor(() => expect(pool.end).toHaveBeenCalledTimes(1));
});
