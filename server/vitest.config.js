import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
    testTimeout: 15000,
    hookTimeout: 20000,
    env: { FITLIFE_QUIET: '1' },
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov', 'json-summary'],
      reportsDirectory: './coverage',
      include: ['src/app.js', 'src/routes.js', 'src/repo.js', 'src/json-repo.js', 'src/docs.js'],
      thresholds: { lines: 50, functions: 50 }
    }
  }
});