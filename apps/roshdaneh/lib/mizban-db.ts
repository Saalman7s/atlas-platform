import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/mizban-client'

const globalForPrisma = globalThis as unknown as { mizbanDb: PrismaClient | undefined }

const adapter = new PrismaPg({ connectionString: process.env.MIZBAN_DATABASE_URL || process.env.ROSHDANEH_DATABASE_URL })

export const db =
  globalForPrisma.mizbanDb ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.mizbanDb = db

export * from '@prisma/mizban-client'