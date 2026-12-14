import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/roshdaneh-client'

const globalForPrisma = globalThis as unknown as {
  __roshdanehDb: PrismaClient | undefined
}

const adapter = new PrismaPg({
  connectionString: process.env.ROSHDANEH_DATABASE_URL,
})

export const db =
  globalForPrisma.__roshdanehDb ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.__roshdanehDb = db

export * from '@prisma/roshdaneh-client'
