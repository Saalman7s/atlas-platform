import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/mizban/schema.prisma',
  datasource: {
    url: env('MIZBAN_DATABASE_URL'),
  },
  migrations: {
    path: 'prisma/mizban/migrations',
    seed: 'tsx prisma/mizban/seed.ts',
  },
})
