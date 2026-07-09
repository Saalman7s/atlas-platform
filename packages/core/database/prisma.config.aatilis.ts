import 'dotenv/config'
import { defineConfig, env } from 'prisma/config'

export default defineConfig({
  schema: 'prisma/aatilis/schema.prisma',
  datasource: {
    url: env('AATILIS_DATABASE_URL'),
  },
})
