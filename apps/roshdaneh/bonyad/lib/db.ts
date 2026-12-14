import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bonyad-roshd-client'

const globalForPrisma = globalThis as unknown as {
  __bonyadRoshdDb: PrismaClient | undefined
}

const adapter = new PrismaPg({
  connectionString: process.env.BONYAD_ROSHD_DATABASE_URL,
})

export const db =
  globalForPrisma.__bonyadRoshdDb ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.__bonyadRoshdDb = db

export * from '@prisma/bonyad-roshd-client'
