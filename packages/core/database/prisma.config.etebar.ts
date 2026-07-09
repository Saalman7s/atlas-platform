import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/etebar/schema.prisma',
  datasource: {
    url: env('ETEBAR_DATABASE_URL'),
  },
  migrations: {
    path: 'prisma/etebar/migrations',
    seed: 'tsx prisma/etebar/seed.ts',
  },
})
