// src/app/api/sites/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import prisma from '@/lib/prisma';
import { syncAdminSitesFromFilesystem } from '@/lib/site-sync';
import { resolveAuthContext } from '@/lib/authz';
import { getSitesLimitForPlan } from '@/lib/pricing';
import {
  generateAdminPassword,
  generateWpUsername,
  isSiteProvisioningConfigured,
  provisionWordPressSite,
} from '@/lib/site-provision';
import { systemLog } from '@/services/system-log';
import { validateSubdomain } from '@/lib/reserved-subdomains';

const PANEL_BASE_DOMAIN = process.env.AATILIS_PANEL_BASE_DOMAIN ?? 'aatilis.ir';

export const runtime = 'nodejs';

// لیست locale های پشتیبانی‌شده برای wp-cli core download --locale=
// پیش‌فرض فارسی؛ کاربر می‌تونه در فرم ساخت سایت تغییرش بده
const SUPPORTED_WP_LOCALES = ['fa_IR', 'en_US', 'ar', 'tr_TR'] as const;

const CreateSiteSchema = z.object({
  // سیاست زیردامنه (طول، برچسب DNS، punycode، فهرست رزرو) تک‌جا در
  // lib/reserved-subdomains.ts است و پایین‌تر با validateSubdomain اعمال
  // می‌شود — عمداً به‌شکل regex دوم اینجا تکرار نشده تا دو فهرست از هم
  // جدا نیفتند.
  subdomain: z.string(),
  domain: z.string().optional(),
  wpVersion: z.string().optional().default('6.7'),
  language: z.enum(SUPPORTED_WP_LOCALES).optional().default('fa_IR'),
});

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

    const { domain, wpVersion, language } = parseResult.data;

    // دروازهٔ معتبر همین‌جاست (سمت سرور): فرم ساخت سایت همین بررسی را برای
    // بازخورد لحظه‌ای هم انجام می‌دهد، ولی آن بررسی جایگزین این یکی نیست —
    // هر کلاینتی می‌تواند مستقیم POST بزند.
    const subdomainCheck = validateSubdomain(parseResult.data.subdomain);
    if (!subdomainCheck.ok) {
      return NextResponse.json({ error: subdomainCheck.message }, { status: 400 });
    }
    const subdomain = subdomainCheck.value;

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

      const limit = subscription.sitesLimit ?? (await getSitesLimitForPlan(subscription.plan));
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

    const provisioningEnabled = isSiteProvisioningConfigured();
    const targetDomain = domain || `${subdomain}.${PANEL_BASE_DOMAIN}`;

    // سیاست موقت (تصمیم محصولی UZ-05): هر سایتی که روی زیردامنه‌ی مشترک
    // uzify.ir ساخته می‌شه (یعنی دامنه‌ی واقعی جداگانه‌ای توسط ادمین وصل نشده)
    // باید noindex پیش‌فرض باشه تا سئوی برند اصلی uzify.ir با محتوای صدها
    // زیردامنه‌ی مشتری رقیق نشه. عمداً این تصمیم اینجا (TypeScript) نگه
    // داشته می‌شه نه هاردکد در wp_helper.py، چون تصمیم موقته و ممکنه عوض بشه.
    const noindex = !domain;

    // aaPanelSiteName را از همین ابتدا برابر دامنه‌ی نهایی می‌گذاریم (نه یک
    // placeholder بی‌معنی) چون این فیلد @unique کلید تطابقیه که site-sync.ts
    // برای پیدا کردن سایت‌های واقعاً ساخته‌شده روی aaPanel استفاده می‌کند؛ به
    // این ترتیب همان sync دوره‌ای (هر ۵ دقیقه، در services/monitoring-service.ts)
    // خودش تشخیص می‌ده سایت روی سرور آماده شده و رکورد را PENDING→ACTIVE می‌کند،
    // حتی اگر فرایند Node.js بین راه ری‌استارت بشه.
    const newSite = await prisma.site.create({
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
        aaPanelSiteName: provisioningEnabled ? targetDomain : `pending-${placeholderId}`,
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

    if (!provisioningEnabled) {
      // SSH تنظیم نشده → فقط رکورد PENDING می‌ماند (مثل رفتار قبلی)
      return NextResponse.json({
        success: true,
        site: newSite,
        message: 'سایت ثبت شد؛ نصب روی سرور به دلیل عدم تنظیم SSH انجام نشد',
      });
    }

    // ── Provisioning واقعی روی aaPanel، به‌صورت fire-and-forget ──
    // این کار می‌تونه تا چند دقیقه طول بکشه (SSH + نصب واقعی وردپرس). قبلاً
    // request اینجا await می‌شد و همین باعث می‌شد پروکسی جلوی سایت (ArvanCloud)
    // با gateway timeout کوتاه‌ترش قبل از تمام‌شدن کار، 504 برگردونه. حالا
    // response فوراً با status=PENDING برمی‌گرده و ساخت واقعی در پس‌زمینه ادامه
    // پیدا می‌کنه؛ نتیجه‌ش یا از همینجا (وقتی پرامیس resolve بشه) یا به‌عنوان
    // fallback توسط sync دوره‌ای در DB آپدیت می‌شه.
    const adminPassword = generateAdminPassword();
    const adminUser = generateWpUsername();
    const siteId = newSite.id;

    void (async () => {
      try {
        const provisionResult = await provisionWordPressSite({
          domain: targetDomain,
          siteTitle: subdomain,
          adminUser,
          adminEmail: auth.email ?? 'admin@example.com',
          adminPassword,
          language,
          noindex,
        });

        if (provisionResult.success) {
          await prisma.site.update({
            where: { id: siteId },
            data: {
              status: 'ACTIVE',
              aaPanelSiteId: provisionResult.aaPanelSiteId || targetDomain,
              aaPanelSiteName: provisionResult.aaPanelSiteName || targetDomain,
              dbName: provisionResult.database || dbName,
              dbUser: provisionResult.dbUser || dbUser,
              dbPassword: provisionResult.dbPassword || dbPassword,
              sslEnabled: !!provisionResult.sslEnabled,
              // username همیشه از پنل قابل مشاهده‌ست؛ رمز فقط تا اولین GET
              // روی /api/sites/[id]/credentials زنده می‌مونه و بعدش null می‌شه
              wpAdminUser: adminUser,
              wpAdminPasswordOnce: adminPassword,
            },
          });

          await systemLog({
            event: 'create',
            userId: auth.id,
            entityId: siteId,
            entityType: 'site',
            description: `WordPress site provisioned: ${targetDomain}`,
          });
          return;
        }

        // provisioning واقعی fail شد → رکورد را FAILED می‌کنیم، نه اینکه پنهانش کنیم
        await prisma.site.update({
          where: { id: siteId },
          data: { status: 'FAILED' },
        });

        await systemLog({
          event: 'create',
          userId: auth.id,
          entityId: siteId,
          entityType: 'site',
          description: `WordPress provisioning failed: ${provisionResult.error}`,
        });
      } catch (err) {
        // خطای غیرمنتظره (مثلاً fail شدن خود کوئری DB) - رکورد PENDING می‌ماند
        // و sync دوره‌ای بعداً وضعیتش رو اصلاح می‌کنه
        console.error('[site-provision] background provisioning error:', err);
      }
    })();

    return NextResponse.json({
      success: true,
      site: newSite,
      message: 'ساخت سایت آغاز شد؛ نصب واقعی روی سرور چند دقیقه طول می‌کشد',
    });
  } catch (error) {
    console.error('Create site error:', error);
    return NextResponse.json(
      { error: 'خطا در ساخت سایت. لطفاً دوباره تلاش کنید.' },
      { status: 500 },
    );
  }
}
