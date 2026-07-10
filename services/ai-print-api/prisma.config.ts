import 'dotenv/config'
import { defineConfig } from 'prisma/config'

// Falls back to a placeholder so `prisma generate` works at Docker build time,
// when the real DATABASE_URL isn't set yet (it's only injected at container
// runtime). `migrate deploy` always runs with the real env var present.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.AI_PRINT_DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build',
  },
})
