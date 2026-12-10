import { defineConfig } from 'vitest/config'
import path from 'node:path'

export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
      '@prisma/roshdaneh-client': path.resolve(__dirname, '.next/standalone/node_modules/@prisma/roshdaneh-client'),
      '@prisma/adapter-pg': path.resolve(__dirname, '../../node_modules/.pnpm/@prisma+adapter-pg@7.8.0/node_modules/@prisma/adapter-pg'),
      '@atlas/auth': path.resolve(__dirname, '../../packages/core/auth/index.ts'),
    },
  },
  test: {
    include: ['lib/**/*.test.ts', 'lib/**/*.test.tsx'],
    exclude: ['node_modules', '.next'],
  },
})
