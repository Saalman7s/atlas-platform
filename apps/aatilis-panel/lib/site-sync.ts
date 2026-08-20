/**
 * Site Sync Service
 *
 * دو روش sync:
 * 1. از طریق aaPanel API (اگر AAPANEL_URL تنظیم شده)
 * 2. از طریق SSH و خواندن مستقیم filesystem (fallback)
 *
 * هر دو روش سایت‌های جدید را با مالکیت admin ثبت می‌کنند.
 *
 * قانون اصلی:
 * - هر سایتی که aaPanel برمی‌گرداند = یک سایت مستقل
 * - subdomain، .local و هر پسوند دیگری = سایت مستقل
 * - کلید یکتای تطابق: aaPanelSiteId (اول) یا aaPanelSiteName (دوم)
 */

import prisma from '@/lib/prisma';
import { systemLog } from '@/services/system-log';
import {
  getAaPanelClient,
  isAaPanelConfigured,
  isSslActive,
  getSslExpiry,
  type AaPanelSite,
  type AaPanelWpSite,
  type AaPanelDatabase,
} from '@aatilis/aapanel';
import { executeSSHCommand, resolvePrivateKey } from '@/lib/ssh-client';

// ─── Constants ────────────────────────────────────────────────────────────────

export const ADMIN_EMAIL = 'admin@aatilis.ir';

const IGNORED_DIRS = new Set([
  'default',
  'localhost',
  '.user.ini',
  'phpmyadmin',
  'pma',
  '127.0.0.1',
  'admin',
]);

const IGNORED_EXTENSIONS = ['.log', '.tmp', '.bak', '.zip', '.tar', '.gz'];

// ─── Result Types ─────────────────────────────────────────────────────────────

export interface SyncResult {
  added: number;
  skipped: number;
  errors: string[];
  method: 'aapanel-api' | 'ssh-filesystem' | 'local-filesystem';
}

// ─── Normalized site entry ────────────────────────────────────────────────────

interface NormalizedSite {
  id: number;        // aaPanel site ID (0 = از filesystem)
  name: string;      // دقیقاً همان name که aaPanel برمی‌گرداند
  path: string;
  wpVersion: string | null;
  sslEnabled: boolean;
  sslExpiresAt: Date | null;
  isWp: boolean;
  dbName: string;
  dbUser: string;
  dbPassword: string;
}

function normalizeRegularSite(s: AaPanelSite): NormalizedSite {
  const isWp = s.project_type === 'WP' || s.project_type === 'WP2';
  return {
    id: s.id,
    name: s.name,
    path: s.path,
    wpVersion: isWp ? 'unknown' : null,
    sslEnabled: isSslActive(s.ssl),
    sslExpiresAt: parseSslExpiry(getSslExpiry(s.ssl)),
    isWp,
    dbName: '',
    dbUser: '',
    dbPassword: '',
  };
}

function normalizeWpSite(s: AaPanelWpSite): NormalizedSite {
  return {
    id: s.id,
    name: s.name,
    path: s.path,
    wpVersion: s.wp_version || 'unknown',
    sslEnabled: isSslActive(s.ssl),
    sslExpiresAt: parseSslExpiry(getSslExpiry(s.ssl)),
    isWp: true,
    dbName: '',
    dbUser: '',
    dbPassword: '',
  };
}

function parseSslExpiry(dateStr: string | null): Date | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function shouldProcessDir(name: string): boolean {
  if (IGNORED_DIRS.has(name)) return false;
  if (name.startsWith('.')) return false;
  if (IGNORED_EXTENSIONS.some((ext) => name.endsWith(ext))) return false;
  return true;
}

/**
 * ساخت subdomain برای آدرس پنل Aatilis (xx.aatilis.ir)
 * از name دقیق سایت - بدون هیچ منطق تفسیری
 *
 * "aatilis.ir"      → "aatilis-ir"
 * "test.aatilis.ir" → "test-aatilis-ir"
 * "aatilis.local"   → "aatilis-local"
 * "mysite"          → "mysite"
 */
function buildPanelSubdomain(siteName: string): string {
  return siteName
    .toLowerCase()
    .replace(/\./g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'site';
}

/**
 * اگر subdomain تکراری بود عدد اضافه می‌کند
 * "aatilis-ir" → "aatilis-ir-2" → "aatilis-ir-3"
 */
async function buildUniqueSubdomain(base: string): Promise<string> {
  let candidate = base;
  let counter = 1;

  while (
    await prisma.site.findUnique({
      where: { subdomain: candidate },
      select: { id: true },
    })
  ) {
    candidate = `${base.slice(0, 47)}-${counter}`;
    counter++;
  }

  return candidate;
}

/**
 * پیدا کردن سایت موجود
 *
 * فقط با دو کلید یکتا چک می‌کند:
 * 1. aaPanelSiteId  → دقیق‌ترین (ID عددی از aaPanel)
 * 2. aaPanelSiteName → نام دقیق سایت ("aatilis.local" ≠ "aatilis.ir")
 *
 * هیچ منطق subdomain استخراجی وجود ندارد - تداخل غیرممکن است
 */
async function findExistingSite(
  aaPanelSiteId: string | null,
  aaPanelSiteName: string,
): Promise<{ id: string; status: string; aaPanelSiteId: string } | null> {
  const select = { id: true, status: true, aaPanelSiteId: true } as const;

  // اول با ID
  if (aaPanelSiteId) {
    const byId = await prisma.site.findUnique({ where: { aaPanelSiteId }, select });
    if (byId) return byId;
  }

  // بعد با name دقیق
  return await prisma.site.findUnique({ where: { aaPanelSiteName }, select });
}

// ─── Core Logic ───────────────────────────────────────────────────────────────

interface ProcessSiteParams {
  adminUserId: string;
  site: NormalizedSite;
}

/**
 * پردازش یک سایت - ثبت یا skip در دیتابیس
 */
async function processSiteEntry(
  params: ProcessSiteParams,
): Promise<'added' | 'skipped'> {
  const { adminUserId, site } = params;

  // siteName = همان name دقیق از aaPanel یا filesystem
  const siteName = site.name;
  const aaPanelSiteId = site.id > 0 ? String(site.id) : null;

  // چک وجود - فقط با ID یا name دقیق
  const existing = await findExistingSite(aaPanelSiteId, siteName);
  if (existing) {
    // سایتی که از POST /api/sites با status=PENDING ساخته شده (provisioning
    // در پس‌زمینه، fire-and-forget) و aaPanelSiteId هنوز واقعی نیست: حالا که
    // خودِ aaPanel این دامنه رو برگردونده یعنی ساخت واقعاً تمام شده - این همون
    // "چک اتمام" است که به‌جای یک polling جداگانه، از همین sync دوره‌ای انجام
    // می‌شه (fallback برای وقتی که فرایند اصلی بین راه ری‌استارت شده باشه).
    const isUnresolvedPending =
      (existing.status === 'PENDING' || existing.status === 'FAILED') &&
      existing.aaPanelSiteId.startsWith('pending-');

    if (isUnresolvedPending) {
      await prisma.site.update({
        where: { id: existing.id },
        data: {
          status: 'ACTIVE',
          aaPanelSiteId: aaPanelSiteId ?? `fs-${siteName}`,
          wpVersion: site.wpVersion ?? undefined,
          sslEnabled: site.sslEnabled,
          sslExpiresAt: site.sslExpiresAt,
          ...(site.dbName && site.dbUser && site.dbPassword
            ? { dbName: site.dbName, dbUser: site.dbUser, dbPassword: site.dbPassword }
            : {}),
        },
      });
      console.log(`[site-sync] ✅ Reconciled pending site → ACTIVE: ${siteName}`);
      return 'skipped';
    }

    // اگر credentials دیتابیس وجود دارد ولی ثبت نشده، آپدیت کن
    if (site.dbName && site.dbUser && site.dbPassword) {
      const current = await prisma.site.findUnique({
        where: { id: existing.id },
        select: { dbName: true, dbUser: true, dbPassword: true },
      });
      if (!current?.dbName || !current?.dbUser || !current?.dbPassword) {
        await prisma.site.update({
          where: { id: existing.id },
          data: { dbName: site.dbName, dbUser: site.dbUser, dbPassword: site.dbPassword },
        });
      }
    }
    return 'skipped';
  }

  // subdomain برای پنل Aatilis
  const subdomainBase = buildPanelSubdomain(siteName);
  const subdomain = await buildUniqueSubdomain(subdomainBase);

  // aaPanelSiteId یکتا - اگر از filesystem بود، از name می‌سازیم
  const finalAaPanelSiteId = aaPanelSiteId ?? `fs-${siteName}`;

  await prisma.site.create({
    data: {
      userId:          adminUserId,
      aaPanelSiteId:   finalAaPanelSiteId,
      aaPanelSiteName: siteName,            // کلید اصلی matching
      domain:          null,                // بعداً توسط کاربر تنظیم می‌شود
      subdomain,                            // آدرس موقت پنل: xx.aatilis.ir
      wpVersion:       site.wpVersion ?? 'unknown',
      dbName:          site.dbName,
      dbUser:          site.dbUser,
      dbPassword:      site.dbPassword,
      status:          'ACTIVE',
      litespeedCache:  true,
      sslEnabled:      site.sslEnabled,
    },
  });

  return 'added';
}

// ─── Main Sync Function ───────────────────────────────────────────────────────

export async function syncSitesForAdmin(): Promise<SyncResult> {
  console.log('[site-sync] Starting syncSitesForAdmin...');

  const adminUser = await prisma.user.findUnique({
    where: { email: ADMIN_EMAIL },
    select: { id: true, email: true },
  });

  if (!adminUser) {
    console.error(
      `[site-sync] FATAL: Admin user not found with email: "${ADMIN_EMAIL}"`,
    );
    const allUsers = await prisma.user.findMany({
      select: { email: true, role: true },
    });
    console.error('[site-sync] Existing users:', JSON.stringify(allUsers));
    return {
      added: 0,
      skipped: 0,
      errors: [`Admin user not found: ${ADMIN_EMAIL}`],
      method: 'aapanel-api',
    };
  }

  console.log(
    `[site-sync] Admin user found: ${adminUser.email} (${adminUser.id})`,
  );

  // روش ۱: aaPanel API
  if (isAaPanelConfigured()) {
    console.log('[site-sync] aaPanel is configured, trying API method...');
    try {
      return await syncViaAaPanelApi(adminUser.id);
    } catch (err) {
      console.warn('[site-sync] aaPanel API failed, falling back to SSH:', err);
    }
  } else {
    console.log('[site-sync] aaPanel not configured, skipping API method.');
  }

  // روش ۲: SSH filesystem
  const sshConfigured = process.env.DEV_SSH_HOST || process.env.SSH_HOST;
  if (sshConfigured) {
    console.log('[site-sync] SSH is configured, trying SSH method...');
    try {
      return await syncViaSSH(adminUser.id);
    } catch (err) {
      console.warn('[site-sync] SSH failed, falling back to local:', err);
    }
  }

  // روش ۳: Local filesystem
  console.log('[site-sync] Falling back to local filesystem method.');
  return await syncViaLocalFilesystem(adminUser.id);
}

/**
 * در GET /api/sites فراخوانی می‌شود - فقط برای ادمین
 */
export async function syncAdminSitesFromFilesystem(
  userId: string,
  email?: string | null,
): Promise<void> {
  const normalizedEmail = (email ?? '').toLowerCase().trim();
  const normalizedAdmin = ADMIN_EMAIL.toLowerCase().trim();

  console.log('[site-sync] syncAdminSitesFromFilesystem called');
  console.log(`[site-sync]   userId  : "${userId}"`);
  console.log(`[site-sync]   email   : "${normalizedEmail}"`);
  console.log(`[site-sync]   expected: "${normalizedAdmin}"`);
  console.log(`[site-sync]   match   : ${normalizedEmail === normalizedAdmin}`);

  if (normalizedEmail !== normalizedAdmin) {
    console.log('[site-sync] Not admin, skipping sync.');
    return;
  }

  try {
    const result = await syncSitesForAdmin();
    console.log('[site-sync] Sync completed:', JSON.stringify(result));
  } catch (err) {
    console.error('[site-sync] Sync failed:', err);
  }
}

// ─── Sync Methods ─────────────────────────────────────────────────────────────

/**
 * روش ۱: sync از طریق aaPanel REST API
 */
async function syncViaAaPanelApi(adminUserId: string): Promise<SyncResult> {
  const client = getAaPanelClient();

  const result: SyncResult = {
    added: 0,
    skipped: 0,
    errors: [],
    method: 'aapanel-api',
  };

  // دریافت موازی هر دو لیست
  const [regularSites, wpSites, dbsResult] = await Promise.allSettled([
    client.getAllSites(),
    client.getAllWpSites(),
    client.getAllDatabases(),
  ]);

  const regularList: AaPanelSite[] =
    regularSites.status === 'fulfilled'
      ? regularSites.value
      : (console.warn('[site-sync] getAllSites() failed:', (regularSites as PromiseRejectedResult).reason), []);

  const wpList: AaPanelWpSite[] =
    wpSites.status === 'fulfilled'
      ? wpSites.value
      : (console.warn('[site-sync] getAllWpSites() failed:', (wpSites as PromiseRejectedResult).reason), []);

  const dbList: AaPanelDatabase[] =
    dbsResult.status === 'fulfilled'
      ? dbsResult.value
      : (console.warn('[site-sync] getAllDatabases() failed:', (dbsResult as PromiseRejectedResult).reason), []);

  // ایجاد map از نام سایت به اطلاعات دیتابیس (ps = نام سایت مرتبط)
  const dbBySiteName = new Map<string, AaPanelDatabase>();
  for (const db of dbList) {
    if (db.ps) dbBySiteName.set(db.ps.toLowerCase(), db);
  }

  console.log(`[site-sync] getAllSites()   → ${regularList.length} sites`);
  console.log(`[site-sync] getAllWpSites() → ${wpList.length} WP sites`);
  console.log(`[site-sync] getAllDatabases() → ${dbList.length} databases`);

  // Merge با اولویت WP data (اطلاعات دقیق‌تر)
  const siteMap = new Map<string, NormalizedSite>();

  for (const s of regularList) {
    if (!s.name) continue;
    siteMap.set(s.name.toLowerCase(), normalizeRegularSite(s));
  }

  for (const s of wpList) {
    if (!s.name) continue;
    siteMap.set(s.name.toLowerCase(), normalizeWpSite(s));
  }

  // تزریق اطلاعات دیتابیس به سایت‌ها
  for (const [key, site] of siteMap) {
    const db = dbBySiteName.get(key);
    if (db) {
      site.dbName     = db.name;
      site.dbUser     = db.username;
      site.dbPassword = db.password;
    }
  }

  console.log(`[site-sync] Total unique sites after merge: ${siteMap.size}`);

  if (siteMap.size === 0) {
    console.warn('[site-sync] ⚠️  No sites found from aaPanel. Check API credentials.');
    return result;
  }

  for (const [, site] of siteMap) {
    try {
      const processed = await processSiteEntry({ adminUserId, site });

      if (processed === 'added') {
        result.added++;
        console.log(
          `[site-sync] ✅ Added: ${site.name}` +
            (site.isWp ? ` (WP ${site.wpVersion})` : ' (PHP)') +
            (site.sslEnabled ? ' [SSL]' : ''),
        );
      } else {
        result.skipped++;
        console.log(`[site-sync] ⏭  Skipped (exists): ${site.name}`);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      result.errors.push(`${site.name}: ${msg}`);
      console.error(`[site-sync] ❌ Error processing ${site.name}:`, msg);
    }
  }

  console.log(
    `[site-sync] Done. Added: ${result.added}, Skipped: ${result.skipped}, Errors: ${result.errors.length}`,
  );

  if (result.added > 0) {
    await systemLog({
      userId: adminUserId,
      action: 'SITES_SYNCED',
      entity: 'Site',
      details: {
        method: 'aapanel-api',
        added: result.added,
        skipped: result.skipped,
        total: siteMap.size,
      },
    });
  }

  return result;
}

/**
 * روش ۲: sync از طریق SSH
 */
async function syncViaSSH(adminUserId: string): Promise<SyncResult> {
  const result: SyncResult = {
    added: 0,
    skipped: 0,
    errors: [],
    method: 'ssh-filesystem',
  };

  const wwwRoot = process.env.AAPANEL_WWWROOT ?? '/www/wwwroot';

  const sshConfig = {
    host: process.env.SSH_HOST ?? process.env.DEV_SSH_HOST ?? '',
    port: parseInt(process.env.SSH_PORT ?? process.env.DEV_SSH_PORT ?? '22', 10),
    username: process.env.SSH_USER ?? process.env.DEV_SSH_USER ?? 'root',
    privateKey: resolvePrivateKey(),
  };

  const cmdResult = await executeSSHCommand(
    sshConfig,
    `ls -1 --color=never ${wwwRoot} 2>/dev/null || echo '__ERROR__'`,
    { timeout: 10_000, retries: 2 },
  );

  if (cmdResult.exitCode !== 0 || cmdResult.stdout.includes('__ERROR__')) {
    throw new Error(`SSH ls failed: ${cmdResult.stderr}`);
  }

  const dirNames = cmdResult.stdout
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  for (const dirName of dirNames) {
    if (!shouldProcessDir(dirName)) continue;

    try {
      const site: NormalizedSite = {
        id: 0,
        name: dirName,                         // نام پوشه = name سایت
        path: `${wwwRoot}/${dirName}`,
        wpVersion: null,
        sslEnabled: false,
        sslExpiresAt: null,
        isWp: false,
        dbName: '',
        dbUser: '',
        dbPassword: '',
      };

      const processed = await processSiteEntry({ adminUserId, site });
      if (processed === 'added') result.added++;
      else result.skipped++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      result.errors.push(`${dirName}: ${msg}`);
    }
  }

  return result;
}

/**
 * روش ۳: Local filesystem (برای محیط dev با volume mount)
 */
async function syncViaLocalFilesystem(
  adminUserId: string,
): Promise<SyncResult> {
  const { readdir } = await import('fs/promises');
  const wwwRoot = process.env.AAPANEL_WWWROOT ?? '/www/wwwroot';

  const result: SyncResult = {
    added: 0,
    skipped: 0,
    errors: [],
    method: 'local-filesystem',
  };

  let entries: string[] = [];
  try {
    const items = await readdir(wwwRoot, { withFileTypes: true });
    entries = items.filter((i) => i.isDirectory()).map((i) => i.name);
  } catch {
    console.log(`[site-sync] Local path ${wwwRoot} not accessible, skipping.`);
    return result;
  }

  for (const dirName of entries) {
    if (!shouldProcessDir(dirName)) continue;

    try {
      const site: NormalizedSite = {
        id: 0,
        name: dirName,                         // نام پوشه = name سایت
        path: `${wwwRoot}/${dirName}`,
        wpVersion: null,
        sslEnabled: false,
        sslExpiresAt: null,
        isWp: false,
        dbName: '',
        dbUser: '',
        dbPassword: '',
      };

      const processed = await processSiteEntry({ adminUserId, site });
      if (processed === 'added') result.added++;
      else result.skipped++;
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      result.errors.push(`${dirName}: ${msg}`);
    }
  }

  return result;
}
