import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrders(tenantId: string, limit = 20) {
    return this.prisma.order.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        jobs: { take: 1, orderBy: { createdAt: 'desc' } },
      },
    });
  }

  async getJobs(tenantId: string, limit = 20) {
    return this.prisma.job.findMany({
      where: { order: { tenantId } },
      orderBy: { createdAt: 'desc' },
      take: limit,
      include: {
        order: {
          select: { externalId: true, status: true },
        },
      },
    });
  }

  async getProviderHealth(tenantId: string) {
    const recentJobs = await this.prisma.job.findMany({
      where: { order: { tenantId } },
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { provider: true, status: true },
    });

    const map = new Map<string, { total: number; failed: number }>();
    for (const job of recentJobs) {
      const provider = job.provider ?? 'unknown';
      const prev = map.get(provider) ?? { total: 0, failed: 0 };
      prev.total += 1;
      if (job.status === 'FAILED') prev.failed += 1;
      map.set(provider, prev);
    }

    return Array.from(map.entries()).map(([provider, data]) => ({
      provider,
      total: data.total,
      failed: data.failed,
      successRate:
        data.total > 0 ? Math.round(((data.total - data.failed) / data.total) * 100) : 100,
    }));
  }

  async getOrdersTimeseries(tenantId: string, days = 30) {
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));

    const orders = await this.prisma.order.findMany({
      where: { tenantId, createdAt: { gte: since } },
      select: { createdAt: true },
    });

    const counts = new Map<string, number>();
    for (let i = 0; i < days; i += 1) {
      const day = new Date(since);
      day.setDate(day.getDate() + i);
      counts.set(day.toISOString().slice(0, 10), 0);
    }

    for (const order of orders) {
      const key = order.createdAt.toISOString().slice(0, 10);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    return Array.from(counts.entries()).map(([date, count]) => ({ date, count }));
  }

  async getAnalytics(tenantId: string) {
    const [ordersCount, jobsCount, filesCount, totalRevenue] = await Promise.all([
      this.prisma.order.count({ where: { tenantId } }),
      this.prisma.job.count({ where: { order: { tenantId } } }),
      this.prisma.file.count({ where: { order: { tenantId } } }),
      this.prisma.order.aggregate({
        where: { tenantId },
        _sum: { totalPrice: true },
      }),
    ]);

    return {
      ordersCount,
      jobsCount,
      filesCount,
      totalRevenue: totalRevenue._sum.totalPrice ?? 0,
    };
  }

  async getOperationalMetrics(tenantId: string) {
    const recentJobs = await this.prisma.job.findMany({
      where: { order: { tenantId } },
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: {
        id: true,
        status: true,
        provider: true,
        createdAt: true,
        result: true,
      },
    });

    const totalJobs = recentJobs.length;
    const failedJobs = recentJobs.filter((job) => job.status === 'FAILED').length;
    const pendingJobs = recentJobs.filter((job) => job.status === 'PENDING').length;
    const runningJobs = recentJobs.filter((job) => job.status === 'RUNNING').length;

    const oldestPending = recentJobs
      .filter((job) => job.status === 'PENDING')
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())[0];

    const now = Date.now();
    const queueLagSeconds = oldestPending
      ? Math.max(0, Math.floor((now - oldestPending.createdAt.getTime()) / 1000))
      : 0;

    const latencyMap = new Map<string, { total: number; count: number }>();
    for (const job of recentJobs) {
      const provider = job.provider ?? 'unknown';
      const result = (job.result ?? null) as { providerLatencyMs?: number } | null;
      const latency = typeof result?.providerLatencyMs === 'number'
        ? result.providerLatencyMs
        : null;

      if (latency === null) {
        continue;
      }

      const current = latencyMap.get(provider) ?? { total: 0, count: 0 };
      current.total += latency;
      current.count += 1;
      latencyMap.set(provider, current);
    }

    const providerLatency = Array.from(latencyMap.entries()).map(([provider, data]) => ({
      provider,
      avgLatencyMs: data.count > 0 ? Math.round(data.total / data.count) : 0,
      samples: data.count,
    }));

    return {
      queue: {
        pendingJobs,
        runningJobs,
        queueLagSeconds,
      },
      failure: {
        totalJobs,
        failedJobs,
        failRate: totalJobs > 0 ? Number(((failedJobs / totalJobs) * 100).toFixed(2)) : 0,
      },
      providerLatency,
    };
  }
}
