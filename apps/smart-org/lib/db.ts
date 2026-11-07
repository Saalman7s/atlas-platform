// Source: apps/mizban/lib/db.ts
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/smart-org-client'

const globalForPrisma = globalThis as unknown as { db: PrismaClient | undefined }

const adapter = new PrismaPg({ connectionString: process.env.SMART_ORG_DATABASE_URL })

export const db =
  globalForPrisma.db ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.db = db

export * from '@prisma/smart-org-client'
