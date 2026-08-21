import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(private readonly prisma: PrismaService) {}

  getLive() {
    return {
      ok: true,
      service: 'kalapix-api',
      timestamp: new Date().toISOString(),
    };
  }

  async getReady() {
    const [database, redis] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
    ]);

    const ok = database.ok && redis.ok;

    return {
      ok,
      timestamp: new Date().toISOString(),
      checks: { database, redis },
    };
  }

  private async checkDatabase() {
    try {
      await this.prisma.$queryRawUnsafe('SELECT 1');
      return { ok: true };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Database check failed',
      };
    }
  }

  private async checkRedis() {
    const client = new Redis({
      host: process.env['REDIS_HOST'] ?? 'localhost',
      port: Number(process.env['REDIS_PORT'] ?? 6379),
      password: process.env['REDIS_PASSWORD'] || undefined,
      lazyConnect: true,
      maxRetriesPerRequest: 1,
    });

    try {
      await client.connect();
      const pong = await client.ping();
      await client.quit();
      return { ok: pong === 'PONG' };
    } catch (error) {
      try { await client.quit(); } catch { client.disconnect(); }
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Redis check failed',
      };
    }
  }
}
