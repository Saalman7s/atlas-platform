import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient as MizbanPrismaClient } from '@prisma/mizban-client'

const globalForMizban = globalThis as unknown as {
  mizbanDb: MizbanPrismaClient | undefined
}

const adapter = new PrismaPg({
  connectionString: process.env.ROSHDANEH_DATABASE_URL,
})

export const mizbanDb =
  globalForMizban.mizbanDb ??
  new MizbanPrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForMizban.mizbanDb = mizbanDb

// Alias for compatibility with mizban app code
export const db = mizbanDb

export * from '@prisma/mizban-client'
