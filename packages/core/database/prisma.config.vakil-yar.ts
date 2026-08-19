import 'dotenv/config'
import { defineConfig } from 'prisma/config'

// Falls back to a placeholder so `prisma generate` works at Docker build time,
// when the real DATABASE_URL isn't set yet (it's only injected at container
// runtime). `migrate`/`db push` always run with the real env var present.
export default defineConfig({
  schema: 'prisma/vakil-yar/schema.prisma',
  datasource: {
    url: process.env.VAKIL_YAR_DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build',
  },
  migrations: {
    path: 'prisma/vakil-yar/migrations',
    seed: 'tsx prisma/vakil-yar/seed.ts',
  },
})
