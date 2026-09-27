import 'dotenv/config'
import { defineConfig } from 'prisma/config'

// Falls back to a placeholder so `prisma generate` works at Docker build time,
// when the real DATABASE_URL isn't set yet (it's only injected at container
// runtime). `migrate`/`db push` always run with the real env var present.
export default defineConfig({
  schema: 'prisma/smart-org/schema.prisma',
  datasource: {
    url: process.env.SMART_ORG_DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build',
  },
  migrations: {
    path: 'prisma/smart-org/migrations',
    seed: 'tsx prisma/smart-org/seed.ts',
  },
})
