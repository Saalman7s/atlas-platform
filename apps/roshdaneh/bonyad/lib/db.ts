import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, type Prisma } from '@prisma/bonyad-roshd-client'

const globalForPrisma = globalThis as unknown as {
  bonyadDb: PrismaClient | undefined
}

const adapter = new PrismaPg({
  connectionString: process.env.BONYAD_ROSHD_DATABASE_URL,
})

export const db =
  globalForPrisma.bonyadDb ??
  new PrismaClient<Prisma.PrismaClientOptions>({
    adapter,
    omit: { user: { avatarData: true }, registrationApplication: { identityDocument: true } },
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.bonyadDb = db

export * from '@prisma/bonyad-roshd-client'
