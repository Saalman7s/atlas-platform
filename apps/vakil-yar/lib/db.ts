import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/vakil-yar-client'

const globalForPrisma = globalThis as unknown as { db: PrismaClient | undefined }

const adapter = new PrismaPg({ connectionString: process.env.VAKIL_YAR_DATABASE_URL })

export const db =
  globalForPrisma.db ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.db = db

export * from '@prisma/vakil-yar-client'
