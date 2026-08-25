import 'dotenv/config'
import { defineConfig } from 'prisma/config'

// Falls back to a placeholder so `prisma generate` works at Docker build time,
// when the real DATABASE_URL isn't set yet (it's only injected at container
// runtime). kalapix-worker never runs `migrate deploy` itself (SKIP_MIGRATIONS
// is set in its prod compose env — kalapix-api owns migrations) but still needs
// this config to generate the Prisma client during the image build.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.KALAPIX_DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build',
  },
})
