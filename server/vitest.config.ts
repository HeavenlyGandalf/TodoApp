import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'config/**/*.test.ts', 'tests/**/*.test.ts'],
    // Recovery deliberately stops its database; run it separately.
    exclude: ['tests/recovery.integration.test.ts'],
  },
});
