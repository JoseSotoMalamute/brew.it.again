import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: { environment: 'node', include: ['tests/storage.rules.test.ts'], fileParallelism: false },
})
