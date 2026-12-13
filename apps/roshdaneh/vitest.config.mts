import { defineConfig } from 'vitest/config'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const appDir = path.dirname(fileURLToPath(import.meta.url))
const socialTestDb = process.env.ROSHDANEH_TEST_DATABASE_URL
const foundationTestDb = process.env.BONYAD_ROSHD_TEST_DATABASE_URL

if (Boolean(socialTestDb) !== Boolean(foundationTestDb)) {
  throw new Error('Configure both ROSHDANEH_TEST_DATABASE_URL and BONYAD_ROSHD_TEST_DATABASE_URL for integration tests.')
}

function databaseTarget(value: string) {
  const parsed = URL.parse(value)
  if (!parsed || !['postgres:', 'postgresql:'].includes(parsed.protocol) || parsed.pathname.length < 2) return null
  return [parsed.hostname, parsed.port || '5432', parsed.pathname, parsed.searchParams.get('schema') || 'public'].join('/')
}

const applicationTargets = [process.env.ROSHDANEH_DATABASE_URL, process.env.BONYAD_ROSHD_DATABASE_URL, process.env.MIZBAN_DATABASE_URL]
  .flatMap((value) => value ? [databaseTarget(value)] : [])
for (const testUrl of [socialTestDb, foundationTestDb]) {
  if (!testUrl) continue
  const target = databaseTarget(testUrl)
  if (!target || applicationTargets.includes(target)) {
    throw new Error('Integration tests require dedicated PostgreSQL databases separate from application databases.')
  }
}

export default defineConfig({
  resolve: {
    alias: {
      '@': appDir,
      '@prisma/roshdaneh-client': path.resolve(appDir, '../../node_modules/@prisma/roshdaneh-client'),
      '@prisma/bonyad-roshd-client': path.resolve(appDir, '../../node_modules/@prisma/bonyad-roshd-client'),
      '@prisma/adapter-pg': path.resolve(appDir, '../../node_modules/@prisma/adapter-pg'),
      '@atlas/auth': path.resolve(appDir, '../../packages/core/auth/index.ts'),
    },
  },
  test: {
    include: ['lib/**/*.test.ts', 'lib/**/*.test.tsx'],
    exclude: ['node_modules', '.next', ...(!socialTestDb ? ['lib/**/*.integration.test.ts'] : [])],
    env: {
      ROSHDANEH_DATABASE_URL: socialTestDb ?? '',
      BONYAD_ROSHD_DATABASE_URL: foundationTestDb ?? '',
      MIZBAN_DATABASE_URL: '',
    },
  },
})
