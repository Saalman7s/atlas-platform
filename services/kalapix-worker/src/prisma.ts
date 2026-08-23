import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import { loadEnvironmentVariables } from './env';

loadEnvironmentVariables();

const databaseUrl = process.env['KALAPIX_DATABASE_URL'];
if (!databaseUrl) {
  throw new Error(
    'KALAPIX_DATABASE_URL is not set. Add it to services/kalapix-worker/.env or project root .env.',
  );
}

export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
  log: process.env['NODE_ENV'] === 'production' ? ['warn', 'error'] : ['warn', 'error'],
});
