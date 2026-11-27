import { defineConfig } from 'vitest/config'

// Unit tests for the playground's pure helpers (`app/utils`, `server/utils`). They import `src/theme/<name>.ts` directly, never `#build`.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['app/**/*.test.ts', 'server/**/*.test.ts']
  }
})
