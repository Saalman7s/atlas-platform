import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { MinioService } from '../storage/minio.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly minioService: MinioService,
  ) {}

  getLive() {
    return {
      ok: true,
      service: 'api',
      timestamp: new Date().toISOString(),
    };
  }

  async getReady() {
    const [database, redis, storage] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkStorage(),
    ]);

    const ok = database.ok && redis.ok && storage.ok;

    return {
      ok,
      timestamp: new Date().toISOString(),
      checks: {
        database,
        redis,
        storage,
      },
    };
  }

  async getProviderConnectivity() {
    const checks = await Promise.all([
      this.checkOpenAiConnectivity(),
      this.checkGeminiConnectivity(),
      this.checkGapGptConnectivity(),
    ]);

    return {
      ok: checks.every((item) => item.ok || item.configured === false),
      timestamp: new Date().toISOString(),
      checks,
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
      try {
        await client.quit();
      } catch {
        client.disconnect();
      }

      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Redis check failed',
      };
    }
  }

  private async checkStorage() {
    try {
      const result = await this.minioService.health();
      return {
        ok: result.ok,
        bucket: result.bucket,
      };
    } catch (error) {
      return {
        ok: false,
        error: error instanceof Error ? error.message : 'Storage check failed',
      };
    }
  }

  private async checkOpenAiConnectivity() {
    const apiKey = process.env['OPENAI_API_KEY'];
    if (!apiKey) {
      return { provider: 'openai', configured: false, ok: false, reason: 'OPENAI_API_KEY missing' };
    }

    return this.pingProvider(
      'openai',
      'https://api.openai.com/v1/models',
      {
        Authorization: `Bearer ${apiKey}`,
      },
    );
  }

  private async checkGeminiConnectivity() {
    const apiKey = process.env['GEMINI_API_KEY'];
    if (!apiKey) {
      return { provider: 'gemini', configured: false, ok: false, reason: 'GEMINI_API_KEY missing' };
    }

    return this.pingProvider(
      'gemini',
      `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`,
    );
  }

  private async checkGapGptConnectivity() {
    const apiKey = process.env['GAPGPT_API_KEY'];
    if (!apiKey) {
      return { provider: 'gapgpt', configured: false, ok: false, reason: 'GAPGPT_API_KEY missing' };
    }

    const baseUrl = this.resolveGapGptBaseUrl();
    return this.pingProvider(
      'gapgpt',
      `${baseUrl}/models`,
      {
        Authorization: `Bearer ${apiKey}`,
      },
    );
  }

  private resolveGapGptBaseUrl(): string {
    const urls = process.env['GAPGPT_BASE_URLS']
      ?.split(',')
      .map((item) => item.trim().replace(/\/+$/, ''))
      .filter((item) => item.length > 0);

    if (urls && urls.length > 0) {
      return urls[0];
    }

    return (process.env['GAPGPT_BASE_URL'] ?? 'https://api.gapapi.com/v1').replace(/\/+$/, '');
  }

  private async pingProvider(
    provider: string,
    url: string,
    headers?: Record<string, string>,
  ) {
    const startedAt = Date.now();

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers,
        signal: AbortSignal.timeout(10_000),
      });

      return {
        provider,
        configured: true,
        ok: response.ok,
        statusCode: response.status,
        latencyMs: Date.now() - startedAt,
      };
    } catch (error) {
      return {
        provider,
        configured: true,
        ok: false,
        latencyMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : 'Provider check failed',
      };
    }
  }
}
