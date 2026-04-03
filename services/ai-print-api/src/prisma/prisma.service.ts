import {
  Injectable,
  OnApplicationShutdown,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { loadEnvironmentVariables } from '../env.loader';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy, OnApplicationShutdown {
  private closePromise: Promise<void> | null = null;

  constructor() {
    loadEnvironmentVariables();

    const databaseUrl = process.env['AIP_DATABASE_URL'];
    if (!databaseUrl) {
      throw new Error(
        'AIP_DATABASE_URL is not set. Add it to services/ai-print-api/.env or project root .env.',
      );
    }

    super({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
      log:
        process.env['NODE_ENV'] === 'production'
          ? ['warn', 'error']
          : ['query', 'info', 'warn', 'error'],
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
      this.closePromise = (async () => {
        await this.$disconnect();
      })();
    }

    await this.closePromise;
  }
}
