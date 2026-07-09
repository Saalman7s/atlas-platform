import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/payroll/schema.prisma',
  datasource: {
    url: env('PAYROLL_DATABASE_URL'),
  },
  migrations: {
    path: 'prisma/payroll/migrations',
    seed: 'tsx prisma/payroll/seed.ts',
  },
})
