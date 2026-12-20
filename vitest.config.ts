import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    globalSetup: ['./test/setup/jinko-mock.ts'],
    passWithNoTests: true,
    testTimeout: 60000,
    hookTimeout: 300000,
    fileParallelism: false
  }
})
