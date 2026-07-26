// src/app/api/sites/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { syncAdminSitesFromFilesystem } from '@/lib/site-sync';
import { resolveAuthContext } from '@/lib/authz';
import {
  generateAdminPassword,
  isSiteProvisioningConfigured,
  provisionWordPressSite,
} from '@/lib/site-provision';
import { systemLog } from '@/services/system-log';

const PANEL_BASE_DOMAIN = process.env.AATILIS_PANEL_BASE_DOMAIN ?? 'aatilis.ir';

export const runtime = 'nodejs';

const CreateSiteSchema = z.object({
  subdomain: z
    .string()
    .min(3, 'حداقل ۳ کاراکتر وارد کنید')
    .max(30, 'حداکثر ۳۰ کاراکتر مجاز است')
    .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, 'فقط حروف انگلیسی کوچک، اعداد و خط‌تیره مجاز است')
    .transform((v) => v.toLowerCase()),
  domain: z.string().optional(),
  wpVersion: z.string().optional().default('6.7'),
});

const PLAN_LIMITS: Record<string, number> = {
  BASIC: 1,
  GROWTH: 3,
  PRO: 10,
  ENTERPRISE: 999999,
};

export async function GET(request: NextRequest) {
  try {
    const auth = await resolveAuthContext(request);
    if (!auth?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await syncAdminSitesFromFilesystem(auth.id, auth.email);

    const where = auth.isAdmin ? {} : { userId: auth.id };

    const sites = await prisma.site.findMany({
      where,
      select: {
        id: true,
        userId: true,
        domain: true,
        subdomain: true,
        aaPanelSiteName: true,   // ← اضافه شد
        wpVersion: true,
        status: true,
        sslEnabled: true,
        sslExpiresAt: true,
        litespeedCache: true,
        createdAt: true,
        updatedAt: true,
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const users = auth.isAdmin
      ? await prisma.user.findMany({
          where: { isActive: true },
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
          orderBy: [{ role: 'asc' }, { name: 'asc' }],
        })
      : [];

    return NextResponse.json({
      success: true,
      sites,
      users,
      isAdmin: auth.isAdmin,
      count: sites.length,
    });
  } catch (error) {
    console.error('Get sites error:', error);
    return NextResponse.json({ error: 'Failed to fetch sites' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await resolveAuthContext(request);
    if (!auth?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: 'ورودی نامعتبر است' }, { status: 400 });
    }

    const parseResult = CreateSiteSchema.safeParse(body);
    if (!parseResult.success) {
      const firstError = parseResult.error.issues[0];
      return NextResponse.json(
        { error: firstError?.message ?? 'ورودی نامعتبر است' },
        { status: 400 },
      );
    }

    const { subdomain, domain, wpVersion } = parseResult.data;

    if (!auth.isAdmin) {
      const subscription = await prisma.subscription.findUnique({
        where: { userId: auth.id },
        select: { plan: true, sitesLimit: true, isActive: true, expiresAt: true },
      });

      if (!subscription || !subscription.isActive || subscription.expiresAt < new Date()) {
        return NextResponse.json({ error: 'ابتدا یک پلن خریداری کنید' }, { status: 403 });
      }

      const currentSiteCount = await prisma.site.count({
        where: { userId: auth.id, status: { not: 'DELETED' } },
      });

      const limit = subscription.sitesLimit ?? PLAN_LIMITS[subscription.plan] ?? 1;
      if (currentSiteCount >= limit) {
        return NextResponse.json(
          { error: 'سقف تعداد سایت‌های پلن شما پر شده' },
          { status: 403 },
        );
      }
    }

    const existingSubdomain = await prisma.site.findUnique({ where: { subdomain } });
    if (existingSubdomain) {
      return NextResponse.json(
        { error: 'این زیردامنه قبلاً استفاده شده است' },
        { status: 409 },
      );
    }

    // مقادیر placeholder یکتا (برای رعایت @unique) تا provisioning واقعی تمام شود
    const placeholderId = crypto.randomUUID();
    const dbName = `wp_${subdomain.replace(/[^a-z0-9]/gi, '_').toLowerCase()}`;
    const dbUser = `db_${Math.random().toString(36).substring(2, 10)}`;
    const dbPassword =
      Math.random().toString(36).substring(2, 15) +
      Math.random().toString(36).substring(2, 15);

    let newSite = await prisma.site.create({
      data: {
        userId: auth.id,
        subdomain,
        domain: domain || null,
        wpVersion,
        dbName,
        dbUser,
        dbPassword,
        status: 'PENDING',
        aaPanelSiteId: `pending-${placeholderId}`,
        aaPanelSiteName: `pending-${placeholderId}`,
        litespeedCache: true,
        sslEnabled: false,
      },
      select: {
        id: true,
        userId: true,
        domain: true,
        subdomain: true,
        aaPanelSiteName: true,
        wpVersion: true,
        status: true,
        sslEnabled: true,
        litespeedCache: true,
        createdAt: true,
      },
    });

    // ── Provisioning واقعی روی aaPanel (اگر SSH تنظیم شده باشد) ──
    if (isSiteProvisioningConfigured()) {
      const targetDomain = domain || `${subdomain}.${PANEL_BASE_DOMAIN}`;
      const adminPassword = generateAdminPassword();

      const provisionResult = await provisionWordPressSite({
        domain: targetDomain,
        siteTitle: subdomain,
        adminUser: 'admin',
        adminEmail: auth.email ?? 'admin@example.com',
        adminPassword,
      });

      if (provisionResult.success) {
        newSite = await prisma.site.update({
          where: { id: newSite.id },
          data: {
            status: 'ACTIVE',
            aaPanelSiteId: provisionResult.aaPanelSiteId || newSite.aaPanelSiteName,
            aaPanelSiteName: provisionResult.aaPanelSiteName || targetDomain,
            dbName: provisionResult.database || dbName,
            dbUser: provisionResult.dbUser || dbUser,
            dbPassword: provisionResult.dbPassword || dbPassword,
          },
          select: {
            id: true,
            userId: true,
            domain: true,
            subdomain: true,
            aaPanelSiteName: true,
            wpVersion: true,
            status: true,
            sslEnabled: true,
            litespeedCache: true,
            createdAt: true,
          },
        });

        await systemLog({
          event: 'create',
          userId: auth.id,
          entityId: newSite.id,
          entityType: 'site',
          description: `WordPress site provisioned: ${targetDomain}`,
        });

        return NextResponse.json({
          success: true,
          site: newSite,
          credentials: {
            adminUrl: provisionResult.adminUrl,
            adminUser: 'admin',
            adminPassword,
          },
          message: 'سایت با موفقیت ساخته و روی سرور نصب شد',
        });
      }

      // provisioning واقعی fail شد → رکورد را FAILED می‌کنیم، نه اینکه پنهانش کنیم
      newSite = await prisma.site.update({
        where: { id: newSite.id },
        data: { status: 'FAILED' },
        select: {
          id: true,
          userId: true,
          domain: true,
          subdomain: true,
          aaPanelSiteName: true,
          wpVersion: true,
          status: true,
          sslEnabled: true,
          litespeedCache: true,
          createdAt: true,
        },
      });

      await systemLog({
        event: 'create',
        userId: auth.id,
        entityId: newSite.id,
        entityType: 'site',
        description: `WordPress provisioning failed: ${provisionResult.error}`,
      });

      return NextResponse.json(
        {
          success: false,
          site: newSite,
          error: `ساخت سایت روی سرور با خطا مواجه شد: ${provisionResult.error}`,
        },
        { status: 502 },
      );
    }

    // SSH تنظیم نشده → فقط رکورد PENDING می‌ماند (مثل رفتار قبلی)
    return NextResponse.json({
      success: true,
      site: newSite,
      message: 'سایت ثبت شد؛ نصب روی سرور به دلیل عدم تنظیم SSH انجام نشد',
    });
  } catch (error) {
    console.error('Create site error:', error);
    return NextResponse.json(
      { error: 'خطا در ساخت سایت. لطفاً دوباره تلاش کنید.' },
      { status: 500 },
    );
  }
}
