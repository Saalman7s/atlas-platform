import { NextRequest, NextResponse } from 'next/server';
import { resolveAuthContext } from '@/lib/authz';
import { prisma } from '@/lib/prisma';
import { createToken, getTokenData } from '@/lib/db-manager-tokens';
import { getAaPanelClient, isAaPanelConfigured } from '@/lib/aapanel-client';

export const runtime = 'nodejs';

const PMA_BASE = process.env.PHPMYADMIN_URL ?? 'http://aatilis-phpmyadmin:80';
// در dev (HTTP) باید Secure حذف بشه، در production (HTTPS) باید بمونه
const IS_HTTPS = process.env.NEXTAUTH_URL?.startsWith('https://') ?? process.env.NODE_ENV === 'production';

/**
 * لاگین server-side به phpMyAdmin و دریافت session cookie
 * جریان: GET → گرفتن token + session → POST با token
 * برمی‌گردانیم: ترکیب GET session cookie + POST cookies (pmaUser-1, pmaAuth-1, etc.)
 */
async function loginToPhpMyAdmin(
  dbUser: string,
  dbPassword: string,
  dbName: string,
): Promise<string[]> {
  // مرحله ۱: GET برای گرفتن session cookie و hidden token
  const getRes = await fetch(`${PMA_BASE}/index.php`, {
    method:  'GET',
    headers: { 'Accept-Encoding': 'identity' },
    redirect: 'manual',
  });

  const getBody = await getRes.text();
  const tokenMatch = getBody.match(/name="token"\s+value="([^"]+)"/);
  const pmaToken = tokenMatch?.[1] ?? '';

  // تمام cookies از GET response را نگه می‌داریم
  const getSetCookies = getRes.headers.getSetCookie?.() ?? [];

  // آخرین phpMyAdmin session cookie (phpMyAdmin چند Set-Cookie می‌فرسته، آخری معتبرترینه)
  const lastPmaCookie = getSetCookies
    .filter((c) => c.startsWith('phpMyAdmin='))
    .pop()
    ?.split(';')[0] ?? '';

  // مرحله ۲: POST با session + token
  const params = new URLSearchParams({
    pma_username: dbUser,
    pma_password: dbPassword,
    pma_db:       dbName,
    server:       '1',
    token:        pmaToken,
  });

  const postRes = await fetch(`${PMA_BASE}/index.php`, {
    method:   'POST',
    headers:  {
      'Content-Type':    'application/x-www-form-urlencoded',
      'Accept-Encoding': 'identity',
      'Cookie':          lastPmaCookie,
      'X-Forwarded-Host': new URL(PMA_BASE).host,
    },
    body:     params.toString(),
    redirect: 'manual',
  });

  const postSetCookies = postRes.headers.getSetCookie?.() ?? [];

  // ترکیب cookies: GET session + POST auth cookies
  // POST cookies آن‌هایی که با همین نام در GET بودند را override می‌کنند
  const cookieMap = new Map<string, string>();
  for (const c of [...getSetCookies, ...postSetCookies]) {
    const name = c.split('=')[0];
    let normalized = c
      .replace(/;\s*Path=\/[^;]*/i, '; Path=/')
      .replace(/;\s*SameSite=Strict/gi, '; SameSite=Lax');
    // در HTTP dev باید Secure حذف بشه وگرنه browser رد می‌کنه
    if (!IS_HTTPS) normalized = normalized.replace(/;\s*Secure/gi, '');
    cookieMap.set(name, normalized);
  }

  return Array.from(cookieMap.values());
}

export async function POST(req: NextRequest) {
  try {
    const auth = await resolveAuthContext(req);
    if (!auth?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { siteId } = await req.json();
    if (!siteId) return NextResponse.json({ error: 'siteId is required' }, { status: 400 });

    const where = auth.isAdmin ? { id: siteId } : { id: siteId, userId: auth.id };
    const site = await prisma.site.findFirst({
      where,
      select: { id: true, dbName: true, dbUser: true, dbPassword: true, aaPanelSiteName: true },
    });

    if (!site) return NextResponse.json({ error: 'Site not found or access denied' }, { status: 404 });

    // اگر credentials خالی است، از aaPanel دریافت و ذخیره می‌کنیم
    if ((!site.dbName || !site.dbUser || !site.dbPassword || site.dbUser === 'manual_user') && isAaPanelConfigured()) {
      try {
        const client = getAaPanelClient();
        const dbList = await client.getAllDatabases();
        if (site.aaPanelSiteName) {
          const matched = dbList.find(
            (db) => db.ps?.toLowerCase() === site.aaPanelSiteName!.toLowerCase(),
          );
          if (matched) {
            await prisma.site.update({
              where: { id: siteId },
              data: {
                dbName:     matched.name,
                dbUser:     matched.username,
                dbPassword: matched.password,
              },
            });
            site.dbName     = matched.name;
            site.dbUser     = matched.username;
            site.dbPassword = matched.password;
          }
        }
      } catch (fetchErr) {
        console.warn('[db-manager/token] Could not fetch DB credentials from aaPanel:', fetchErr);
      }
    }

    if (!site.dbUser || !site.dbPassword) {
      return NextResponse.json({ error: 'اطلاعات دیتابیس این سایت ثبت نشده است' }, { status: 422 });
    }

    // تابع کمکی: refresh credentials از aaPanel
    const refreshCredentialsFromAaPanel = async (): Promise<boolean> => {
      if (!isAaPanelConfigured() || !site.aaPanelSiteName) return false;
      try {
        const client = getAaPanelClient();
        const dbList = await client.getAllDatabases();
        const siteLower = site.aaPanelSiteName.toLowerCase();
        const matched = dbList.find(
          (db) =>
            db.ps?.toLowerCase() === siteLower ||
            db.name?.toLowerCase().includes(siteLower.replace(/\./g, '_')),
        );
        if (matched) {
          await prisma.site.update({
            where: { id: siteId },
            data: { dbName: matched.name, dbUser: matched.username, dbPassword: matched.password },
          });
          site.dbName     = matched.name;
          site.dbUser     = matched.username;
          site.dbPassword = matched.password;
          console.log('[db-manager/token] Refreshed credentials from aaPanel:', matched.name);
          return true;
        }
      } catch (err) {
        console.warn('[db-manager/token] Failed to refresh credentials from aaPanel:', err);
      }
      return false;
    };

    // لاگین server-side به phpMyAdmin و دریافت session cookie
    // ابتدا با credentials سایت تلاش می‌کنیم، در صورت شکست با root از aaPanel
    let pmaCookies: string[] = [];
    try {
      pmaCookies = await loginToPhpMyAdmin(site.dbUser, site.dbPassword, site.dbName ?? '');

      // بررسی موفقیت login: باید pmaUser-1 در cookies باشد
      const loginOk = pmaCookies.some((c) => c.startsWith('pmaUser-'));
      if (!loginOk && isAaPanelConfigured()) {
        console.warn('[db-manager/token] Login with site credentials failed, refreshing from aaPanel...');
        const refreshed = await refreshCredentialsFromAaPanel();
        if (refreshed) {
          pmaCookies = await loginToPhpMyAdmin(site.dbUser!, site.dbPassword!, site.dbName ?? '');
          const loginOk2 = pmaCookies.some((c) => c.startsWith('pmaUser-'));
          if (!loginOk2) {
            // اگر credentials جدید هم کار نکرد، با root تلاش کن
            const rootPassword = await getAaPanelClient().getMysqlRootPassword();
            pmaCookies = await loginToPhpMyAdmin('root', rootPassword, site.dbName ?? '');
          }
        } else {
          const rootPassword = await getAaPanelClient().getMysqlRootPassword();
          pmaCookies = await loginToPhpMyAdmin('root', rootPassword, site.dbName ?? '');
        }
      }
    } catch (loginErr) {
      console.warn('[db-manager/token] phpMyAdmin login failed:', loginErr);
      // آخرین تلاش با root از aaPanel
      if (isAaPanelConfigured()) {
        try {
          const rootPassword = await getAaPanelClient().getMysqlRootPassword();
          pmaCookies = await loginToPhpMyAdmin('root', rootPassword, site.dbName ?? '');
          const loginOkRoot = pmaCookies.some((c) => c.startsWith('pmaUser-'));
          if (!loginOkRoot) {
            const refreshed = await refreshCredentialsFromAaPanel();
            if (refreshed) {
              pmaCookies = await loginToPhpMyAdmin(site.dbUser!, site.dbPassword!, site.dbName ?? '');
            }
          }
        } catch (rootErr) {
          console.warn('[db-manager/token] Root login also failed:', rootErr);
        }
      }
    }

    // توکن برای اعتبارسنجی proxy
    const token = createToken({
      dbName:     site.dbName,
      dbUser:     site.dbUser,
      dbPassword: site.dbPassword,
    });

    const response = NextResponse.json({ token, ok: true });

    // توکن proxy
    response.cookies.set('pma_proxy_token', token, {
      httpOnly: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 30 * 60,
    });

    // forward کردن session cookie های phpMyAdmin به client
    // cookies در loginToPhpMyAdmin قبلاً normalize شده‌اند (Path=/, no Secure, SameSite=Lax)
    for (const cookie of pmaCookies) {
      response.headers.append('set-cookie', cookie);
    }

    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  const token = req.cookies.get('pma_proxy_token')?.value ?? req.nextUrl.searchParams.get('token') ?? '';
  const data = token ? getTokenData(token) : null;
  if (!data) return NextResponse.json({ valid: false }, { status: 401 });
  return NextResponse.json({ valid: true });
}
