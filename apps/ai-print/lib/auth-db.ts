import { PrismaClient } from '@prisma/ai-print-client';

const globalForPrisma = globalThis as unknown as { authDb: PrismaClient | undefined };

/**
 * Prisma client scoped to NextAuth's CredentialsProvider (User/OTP lookups
 * during login). Not a general-purpose db handle — business data (tenants,
 * providers, orders, ...) goes through ai-print-api, never direct Prisma
 * from the dashboard.
 */
export const authDb =
  globalForPrisma.authDb ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.authDb = authDb;
