import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/ai-print/schema.prisma',
  datasource: {
    url: env('AI_PRINT_DATABASE_URL'),
  },
  migrations: {
    path: 'prisma/ai-print/migrations',
    seed: 'tsx prisma/ai-print/seed.ts',
  },
})
