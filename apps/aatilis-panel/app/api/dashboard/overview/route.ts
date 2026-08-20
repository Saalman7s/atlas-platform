import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/auth-options';
import prisma from '@/lib/prisma';

export const runtime = 'nodejs';

// Kept in sync with app/api/sites/route.ts's PANEL_BASE_DOMAIN — this is
// only a display fallback for sites without a custom domain yet.
const PANEL_BASE_DOMAIN = process.env.AATILIS_PANEL_BASE_DOMAIN ?? 'aatilis.ir';

type MonthPoint = {
  label: string;
  value: number;
};

const monthKey = (value: Date): string =>
  `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}`;

const getLast12Months = (): Date[] => {
  const now = new Date();
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (11 - index), 1);
    return date;
  });
};

/**
 * GET /api/dashboard/overview
 * Aggregated dashboard metrics for Metronic widgets
 */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const userId = session.user.id;
    const now = new Date();

    const [subscription, sites, domains, backups] = await Promise.all([
      prisma.subscription.findUnique({
        where: { userId },
        select: {
          plan: true,
          isActive: true,
          sitesLimit: true,
          sitesUsed: true,
          diskQuota: true,
          diskUsed: true,
          bandwidth: true,
          bandwidthUsed: true,
          expiresAt: true,
        },
      }),
      prisma.site.findMany({
        where: { userId },
        select: {
          id: true,
          domain: true,
          subdomain: true,
          status: true,
          sslEnabled: true,
          litespeedCache: true,
          diskUsage: true,
          monthlyVisits: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.domain.findMany({
        where: { userId },
        select: {
          id: true,
          domain: true,
          status: true,
          expiresAt: true,
          createdAt: true,
        },
      }),
      prisma.backup.findMany({
        where: { site: { userId } },
        select: {
          id: true,
          createdAt: true,
        },
      }),
    ]);

    const sitesTotal = sites.length;
    const activeSites = sites.filter((item) => item.status === 'ACTIVE').length;
    const pendingSites = sites.filter((item) => item.status === 'PENDING').length;

    const domainsTotal = domains.length;
    const activeDomains = domains.filter((item) => item.status === 'ACTIVE').length;
    const pendingDomains = domains.filter(
      (item) => item.status === 'PENDING' || item.status === 'REGISTERING',
    ).length;

    const backupsTotal = backups.length;
    const monthlyVisits = sites.reduce(
      (sum, item) => sum + (item.monthlyVisits || 0),
      0,
    );
    const diskUsageMb = sites.reduce((sum, item) => sum + (item.diskUsage || 0), 0);

    const months = getLast12Months();
    const monthMap: Record<string, number> = Object.fromEntries(
      months.map((month) => [monthKey(month), 0]),
    );

    for (const site of sites) {
      const key = monthKey(site.createdAt);
      if (key in monthMap) monthMap[key] += 12;
    }

    for (const domain of domains) {
      const key = monthKey(domain.createdAt);
      if (key in monthMap) monthMap[key] += 8;
    }

    for (const backup of backups) {
      const key = monthKey(backup.createdAt);
      if (key in monthMap) monthMap[key] += 2;
    }

    const monthlyActivity: MonthPoint[] = months.map((month) => {
      const key = monthKey(month);
      return {
        label: month.toLocaleString('en-US', { month: 'short' }),
        value: monthMap[key] ?? 0,
      };
    });

    const nextExpiringDomain = domains
      .filter((item) => item.expiresAt && item.expiresAt > now)
      .sort((a, b) => {
        if (!a.expiresAt || !b.expiresAt) return 0;
        return a.expiresAt.getTime() - b.expiresAt.getTime();
      })[0];

    const recentSites = sites.slice(0, 20).map((site) => {
      let healthScore = 2;
      if (site.status === 'ACTIVE') healthScore += 2;
      if (site.sslEnabled) healthScore += 0.5;
      if (site.litespeedCache) healthScore += 0.5;

      return {
        id: site.id,
        name: site.domain || `${site.subdomain}.${PANEL_BASE_DOMAIN}`,
        description:
          site.status === 'ACTIVE'
            ? 'Operational WordPress instance'
            : 'Provisioning in progress',
        rating: Math.min(5, Math.max(1, healthScore)),
        updatedAt: site.updatedAt,
      };
    });

    return NextResponse.json({
      success: true,
      summary: {
        sitesTotal,
        activeSites,
        pendingSites,
        domainsTotal,
        activeDomains,
        pendingDomains,
        backupsTotal,
        monthlyVisits,
        diskUsageMb,
        subscription,
      },
      monthlyActivity,
      recentSites,
      nextEvents: {
        subscriptionExpiry: subscription?.expiresAt || null,
        nextDomainExpiry: nextExpiringDomain
          ? {
              domain: nextExpiringDomain.domain,
              expiresAt: nextExpiringDomain.expiresAt,
            }
          : null,
      },
    });
  } catch (error) {
    console.error('Get dashboard overview error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard overview' },
      { status: 500 },
    );
  }
}
