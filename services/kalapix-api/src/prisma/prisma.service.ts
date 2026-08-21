import {
  Injectable,
  OnApplicationShutdown,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import { loadEnvironmentVariables } from '../env.loader';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy, OnApplicationShutdown {
  private closePromise: Promise<void> | null = null;

  constructor() {
    loadEnvironmentVariables();

    const databaseUrl = process.env['KALAPIX_DATABASE_URL'];
    if (!databaseUrl) {
      throw new Error(
        'KALAPIX_DATABASE_URL is not set. Add it to services/kalapix-api/.env or project root .env.',
      );
    }

    super({
      adapter: new PrismaPg({ connectionString: databaseUrl }),
      log:
        process.env['NODE_ENV'] === 'production'
          ? ['warn', 'error']
          : ['info', 'warn', 'error'],
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.closeConnections();
  }

  async onApplicationShutdown(): Promise<void> {
    await this.closeConnections();
  }

  private async closeConnections(): Promise<void> {
    if (!this.closePromise) {
      this.closePromise = this.$disconnect();
    }
    await this.closePromise;
  }
}
