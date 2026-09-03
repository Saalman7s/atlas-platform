// Source: apps/bazaar/lib/db.ts
// کالاپیکس تنها برای احراز هویت مستقیم به دیتابیس وصل می‌شود؛ بقیهٔ داده‌ها از
// طریق پروکسی `/api/kalapix/*` از `services/kalapix-api` می‌آیند، نه از اینجا.
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/kalapix-client'

const globalForPrisma = globalThis as unknown as { db: PrismaClient | undefined }

const adapter = new PrismaPg({ connectionString: process.env.KALAPIX_DATABASE_URL })

export const db =
  globalForPrisma.db ??
  new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.db = db
