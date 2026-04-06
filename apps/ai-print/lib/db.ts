import { PrismaClient } from '@prisma/ai-print-client'

const globalForPrisma = globalThis as unknown as { db: PrismaClient | undefined }

export const db =
  globalForPrisma.db ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.db = db

export * from '@prisma/ai-print-client'
