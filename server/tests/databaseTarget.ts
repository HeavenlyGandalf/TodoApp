export function assertTestDatabase(url: string, workingUrl?: string): void {
  const parsed = new URL(url);
  const working = workingUrl ? new URL(workingUrl) : undefined;
  if (
    !['localhost', '127.0.0.1'].includes(parsed.hostname) ||
    parsed.pathname !== '/todoapp_batch02_test' ||
    (working && parsed.port === working.port && parsed.pathname === working.pathname)
  ) {
    throw new Error('Use a dedicated local todoapp_batch02_test database');
  }
}
