import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, type Prisma } from '@prisma/roshdaneh-client'

const globalForPrisma = globalThis as unknown as {
  roshdanehDb: PrismaClient | undefined
}

const adapter = new PrismaPg({
  connectionString: process.env.ROSHDANEH_DATABASE_URL,
})

export const db =
  globalForPrisma.roshdanehDb ??
  new PrismaClient<Prisma.PrismaClientOptions>({
    adapter,
    omit: { club: { logoData: true } },
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.roshdanehDb = db

export * from '@prisma/roshdaneh-client'
