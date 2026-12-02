import { defineConfig } from 'vitest/config';

// One test runner for the whole repo: `npm test` finds every *.test.ts(x) file
// in shared/, server/ and client/.
export default defineConfig({
  test: {
    include: ['{shared,server,client}/**/*.test.{ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**'],
  },
});
