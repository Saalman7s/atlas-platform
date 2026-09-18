/**
 * حلقهٔ کشف دامنه — موتور جست‌وجو.
 *
 * ⚠️ از ۱۴۰۵/۰۶/۲۷ موتور پیش‌فرض **برتینا** است، نه گوگل
 * (docs/kalapix/DECISION_GOOGLE_SEARCH.md): گوگل از IP سرور dev بلافاصله
 * CAPTCHA می‌دهد و API جست‌وجوی پولی هم منتفی است.
 *
 * شاخهٔ گوگل (`searchGoogleForDomains` و کل زیرساخت viewer اپراتور زیرش)
 * عمداً **حذف نشده، فقط غیرفعال** است — AGENT_TEMPLATE قانون ۲. برای
 * برگرداندنش کافی است فراخوان در `scripts/discover-source-domains.ts` با
 * `DISCOVERY_SEARCH_ENGINE=google` اجرا شود.
 */
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { Page } from 'playwright';
import { withPage, RateLimiter, type StoredCookie } from '@atlas/scraper';
import { extractDomainsFromBertinaHtml, extractDomainsFromResultHrefs, looksLikeGoogleCaptcha } from './discovery-core';
import { fetchBertinaSearchResponse } from './bertina';
import { scraperSessionStore } from '../scraper-sessions';
import { prisma } from '../prisma';

// ---------------------------------------------------------------------------
// گاردهای برتینا — درس ۴۰۳ ی ۱۴۰۵/۰۶/۲۷
//
// اندازه‌گیری اول نشست معماری با ~۲۵ درخواست و فاصلهٔ **۱ ثانیه** انجام شد و
// نتیجه‌اش یک ۴۰۳ چندساعته روی کل `search.bertina.ir` بود (nginx، همهٔ
// مسیرها، حتی /robots.txt — از IP سرور dev و از خروجی شبکهٔ دیگر هم). پس
// «۱ ثانیه مشکلی نداشت» غلط از آب درآمد و پیش‌فرض‌ها این‌طور سفت شدند:
// ---------------------------------------------------------------------------

/** پیش‌فرض ۱۰ ثانیه — ده برابر نرخی که بلاکمان کرد. با env قابل تنظیم. */
const BERTINA_MIN_DELAY_MS = Number(process.env['DISCOVERY_BERTINA_DELAY_MS'] ?? 10_000);
/** ±۴۰٪ نوسان تصادفی: فاصلهٔ کاملاً ثابت خودش امضای ربات است. */
const BERTINA_JITTER_RATIO = Number(process.env['DISCOVERY_BERTINA_JITTER'] ?? 0.4);
/** سقف کل درخواست‌های برتینا در یک شبانه‌روز، مشترک بین همهٔ اجراها (در دیتابیس). */
const BERTINA_DAILY_BUDGET = Number(process.env['DISCOVERY_BERTINA_DAILY_BUDGET'] ?? 300);
/** کلید بودجهٔ روزانه در جدول `processing_state`. */
const BERTINA_BUDGET_KEY = 'kalapix_discovery_bertina_budget';
const BERTINA_HOST = 'search.bertina.ir';
const bertinaLimiter = new RateLimiter(BERTINA_MIN_DELAY_MS);

/** ۴۰۳ برتینا = بلاک لبه، نه خطای گذرا. دیدنش یعنی اجرا فوراً بایستد. */
export class BertinaBlockedError extends Error {
  constructor(public readonly status: number) {
    super(`برتینا درخواست را رد کرد (HTTP ${status}) — بلاک لبه است، نه خطای گذرا. اجرا متوقف شد.`);
    this.name = 'BertinaBlockedError';
  }
}

/** بودجهٔ روزانه تمام شد — نه بلاک، فقط سقف خودخواستهٔ ما. */
export class BertinaBudgetExhaustedError extends Error {
  constructor(public readonly used: number, public readonly budget: number) {
    super(`بودجهٔ روزانهٔ جست‌وجوی برتینا تمام شد (${used}/${budget}).`);
    this.name = 'BertinaBudgetExhaustedError';
  }
}

/**
 * circuit breaker سطح پروسه: بعد از اولین ۴۰۳ هیچ درخواست دیگری در همین
 * اجرا زده نمی‌شود — نه retry، نه بارکد بعدی.
 */
let bertinaTripped = false;
export function isBertinaTripped(): boolean {
  return bertinaTripped;
}
/** فقط برای تست — وضعیت breaker را صفر می‌کند. */
export function resetBertinaBreaker(): void {
  bertinaTripped = false;
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

type BudgetState = { date: string; used: number };

/**
 * یک واحد از بودجهٔ روزانه برمی‌دارد. بودجه در `processing_state` است (نه
 * حافظهٔ پروسه) تا چند اجرای پشت‌سرهم در یک روز مجموعاً از سقف رد نشوند —
 * دقیقاً همان سناریویی که بار اول به ۴۰۳ رسید.
 */
async function consumeDailyBudget(): Promise<void> {
  const row = await prisma.processingState.findUnique({ where: { key: BERTINA_BUDGET_KEY } });
  let state: BudgetState = { date: todayKey(), used: 0 };
  if (row?.value) {
    try {
      const parsed = JSON.parse(row.value) as BudgetState;
      if (parsed.date === todayKey()) state = parsed;
    } catch {
      // مقدار خراب = مثل روز جدید رفتار کن
    }
  }

  if (state.used >= BERTINA_DAILY_BUDGET) throw new BertinaBudgetExhaustedError(state.used, BERTINA_DAILY_BUDGET);

  const next: BudgetState = { date: state.date, used: state.used + 1 };
  await prisma.processingState.upsert({
    where: { key: BERTINA_BUDGET_KEY },
    create: { key: BERTINA_BUDGET_KEY, value: JSON.stringify(next) },
    update: { value: JSON.stringify(next) },
  });
}

/** فاصلهٔ پایه + نوسان تصادفی. */
async function bertinaThrottle(): Promise<void> {
  await bertinaLimiter.wait(BERTINA_HOST);
  const jitter = BERTINA_MIN_DELAY_MS * BERTINA_JITTER_RATIO * (Math.random() * 2 - 1);
  const extra = Math.max(0, Math.round(jitter));
  if (extra > 0) await new Promise((r) => setTimeout(r, extra));
}

/**
 * موتور کشف فعلی: بارکد را در برتینا جست‌وجو می‌کند و فقط **دامنهٔ** نتایج
 * خارجی را برمی‌گرداند (نه تصویر، نه URL کامل) — گام ۱ حلقهٔ کشف.
 *
 * کوکی اجباری نیست: اگر نشست ذخیره‌شدهٔ `bertina.ir` باشد استفاده می‌شود و
 * اگر نه بدون کوکی می‌رود. هیچ Playwright‌ای در این مسیر نیست — یک `fetch`.
 *
 * نویز غیرفروشگاهی (`instagram.com`, `rasmio.com`, `barcodeapp.ir`، خود
 * `bertina.ir`، مقایسه‌گرهای قیمت، ...) در `discovery-core` فیلتر می‌شود،
 * پس هرگز به `source_domains` نمی‌رسد.
 *
 * ⛔ روی ۴۰۳ **هیچ retry نمی‌کند** — `BertinaBlockedError` پرتاب می‌کند و
 * breaker را برای بقیهٔ اجرا می‌بندد.
 */
export async function searchBertinaForDomains(barcode: string, maxResults = 10): Promise<string[]> {
  if (bertinaTripped) throw new BertinaBlockedError(403);

  await consumeDailyBudget();
  await bertinaThrottle();

  const { status, html } = await fetchBertinaSearchResponse(barcode);
  if (status === 403 || status === 429) {
    bertinaTripped = true;
    throw new BertinaBlockedError(status);
  }
  if (!html) return [];
  return extractDomainsFromBertinaHtml(html, maxResults);
}

const BLOCKED_ROUTE_DOMAINS = [
  'doubleclick.net', 'google-analytics.com', 'googletagmanager.com', 'facebook.com', 'twitter.com',
];

/** کلید مشترک با `services/kalapix-api/src/discovery-status/discovery-status.service.ts` — همان جدول `processing_state`. */
const PAUSE_STATE_KEY = 'kalapix_discovery_google_pause';
/**
 * پورت سرور محلی «نمایش زندهٔ CAPTCHA» — فقط برای dev، بدون احراز هویت.
 * در `docker-compose.dev.yml` روی کانتینر kalapix-worker map شده. هرگز نباید
 * خارج از localhost در دسترس باشد.
 */
const VIEWER_PORT = Number(process.env['DISCOVERY_CAPTCHA_VIEWER_PORT'] ?? 3913);
const CAPTCHA_POLL_MS = 1500;
/** اگر تا این مدت نه خودِ اپراتور در viewer حلش کرد نه از داشبورد رد کرد، بی‌خیال این بارکد می‌شویم. */
const CAPTCHA_GIVE_UP_MS = 15 * 60 * 1000;

type PauseState = { paused: boolean; barcode: string | null; viewerUrl: string | null; pausedAt: string | null; resumedAt: string | null };

async function writePauseState(barcode: string, viewerUrl: string): Promise<void> {
  const value: PauseState = { paused: true, barcode, viewerUrl, pausedAt: new Date().toISOString(), resumedAt: null };
  await prisma.processingState.upsert({
    where: { key: PAUSE_STATE_KEY },
    create: { key: PAUSE_STATE_KEY, value: JSON.stringify(value) },
    update: { value: JSON.stringify(value) },
  });
}

async function clearPauseState(): Promise<void> {
  await prisma.processingState
    .update({ where: { key: PAUSE_STATE_KEY }, data: { value: JSON.stringify({ paused: false }) } })
    .catch(() => {});
}

/** اپراتور از داشبورد «رد کن» زده — یعنی بی‌خیال این CAPTCHA شویم، نه این‌که حلش کرده. */
async function operatorSkipped(): Promise<boolean> {
  const row = await prisma.processingState.findUnique({ where: { key: PAUSE_STATE_KEY } });
  if (!row?.value) return false;
  try {
    return (JSON.parse(row.value) as PauseState).paused === false;
  } catch {
    return false;
  }
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const raw = Buffer.concat(chunks).toString('utf-8');
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

/**
 * سرور HTTP محلی و موقت که فقط تا حل‌شدن CAPTCHA زنده است — عکس زندهٔ صفحه
 * را می‌دهد و کلیک/تایپ اپراتور را روی همان صفحهٔ واقعی Playwright اجرا
 * می‌کند (نه یک صفحهٔ جدا). داشبورد کالاپیکس آن را در یک `<img>` polling
 * نشان می‌دهد — `apps/kalapix/app/dashboard/page.tsx`.
 */
function startCaptchaViewerServer(page: Page): ReturnType<typeof createServer> {
  const server = createServer(async (req: IncomingMessage, res: ServerResponse) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
    try {
      const url = new URL(req.url ?? '/', 'http://internal');
      if (url.pathname === '/screenshot' && req.method === 'GET') {
        const buf = await page.screenshot({ type: 'jpeg', quality: 55 });
        res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'no-store' });
        res.end(buf);
        return;
      }
      if (url.pathname === '/click' && req.method === 'POST') {
        const body = await readJsonBody(req);
        await page.mouse.click(Number(body['x']), Number(body['y']));
        res.writeHead(200);
        res.end('ok');
        return;
      }
      if (url.pathname === '/type' && req.method === 'POST') {
        const body = await readJsonBody(req);
        await page.keyboard.type(String(body['text'] ?? ''));
        res.writeHead(200);
        res.end('ok');
        return;
      }
      if (url.pathname === '/key' && req.method === 'POST') {
        const body = await readJsonBody(req);
        await page.keyboard.press(String(body['key'] ?? 'Enter'));
        res.writeHead(200);
        res.end('ok');
        return;
      }
      if (url.pathname === '/reload' && req.method === 'POST') {
        // مخصوص وقتی reCAPTCHA روی «در حال بررسی...» گیر می‌کند و هیچ‌وقت
        // برنمی‌گردد — رفرش واقعی صفحه، نه فقط رفرش تصویر.
        await page.reload({ waitUntil: 'domcontentloaded', timeout: 15_000 }).catch(() => {});
        res.writeHead(200);
        res.end('ok');
        return;
      }
      res.writeHead(404);
      res.end();
    } catch (e) {
      res.writeHead(500);
      res.end(e instanceof Error ? e.message : String(e));
    }
  });
  server.listen(VIEWER_PORT, '0.0.0.0');
  return server;
}

/**
 * روی CAPTCHA گوگل هرگز خودکار حل نمی‌کند: همان صفحهٔ واقعی Playwright را
 * (نه یک نمونهٔ جدید) از طریق یک سرور محلی موقت به داشبورد کالاپیکس نمایش
 * می‌دهد تا اپراتور خودش در viewer کلیک/حل کند. هر ۱.۵ ثانیه چک می‌کند که
 * آیا صفحه دیگر CAPTCHA نیست (یعنی اپراتور حلش کرد) یا از داشبورد «رد کن»
 * زده شده. بعد از `CAPTCHA_GIVE_UP_MS` بدون پاسخ، بی‌خیال می‌شود.
 */
async function waitForCaptchaResolution(page: Page, barcode: string): Promise<'solved' | 'skipped'> {
  const server = startCaptchaViewerServer(page);
  await writePauseState(barcode, `http://localhost:${VIEWER_PORT}`);

  const deadline = Date.now() + CAPTCHA_GIVE_UP_MS;
  try {
    while (Date.now() < deadline) {
      await page.waitForTimeout(CAPTCHA_POLL_MS);
      if (await operatorSkipped()) return 'skipped';
      const bodyText = await page.evaluate(() => document.body?.innerText ?? '').catch(() => '');
      if (!looksLikeGoogleCaptcha(page.url(), bodyText)) {
        // اعتماد تازهٔ به‌دست‌آمده (کوکی‌های جدیدی که گوگل درست بعد از حل
        // CAPTCHA ست می‌کند) را ذخیره می‌کنیم — وگرنه چون `withPage` بعد از
        // هر جست‌وجو کل context را می‌بندد، همین الان که حل شد دوباره از صفر
        // شروع می‌شد و بارکد بعدی دوباره کپچا می‌گرفت.
        await persistGoogleCookies(page);
        return 'solved';
      }
    }
    return 'skipped';
  } finally {
    server.close();
    await clearPauseState();
  }
}

async function persistGoogleCookies(page: Page): Promise<void> {
  try {
    const cookies = await page.context().cookies();
    const googleCookies: StoredCookie[] = cookies
      .filter((c) => c.domain.includes('google.com'))
      .map((c) => ({ name: c.name, value: c.value, domain: c.domain, path: c.path }));
    if (googleCookies.length) await scraperSessionStore.save('google.com', googleCookies);
  } catch {
    // best-effort — نبود کوکی تازه فقط یعنی اجرای بعدی از همان نشستِ قدیمی استفاده می‌کند
  }
}

async function extractResultHrefs(page: Page): Promise<string[]> {
  try {
    await page.waitForSelector('a[href]', { timeout: 5000 });
  } catch {
    // best-effort — proceed with whatever rendered
  }
  return page.$$eval('a[href]', (links) => links.map((a) => a.getAttribute('href') ?? ''));
}

/**
 * ⛔ **غیرفعال از ۱۴۰۵/۰۶/۲۷ — جایگزینش `searchBertinaForDomains` است.**
 * حذف نشده (AGENT_TEMPLATE قانون ۲) تا اگر روزی IP تمیز یا نشست گوگل
 * فراهم شد، فقط با `DISCOVERY_SEARCH_ENGINE=google` برگردد.
 *
 * جست‌وجوی وب معمولی گوگل (نه جست‌وجوی تصویر — بدون `udm=2`) برای یک بارکد،
 * و استخراج فقط دامنهٔ نتایج — گام ۱ حلقهٔ کشف
 * (docs/kalapix/IMAGE_COVERAGE_STRATEGY.md §۴). فراخوان مسئول
 * throttle‌کردن بین بارکدهاست (این تابع خودش RateLimiter ندارد چون قرار
 * است حداکثر یک بار به‌ازای هر بارکد صدا زده شود، نه به‌ازای هر دامنه).
 *
 * روی CAPTCHA هرگز خودکار حل نمی‌کند — منتظر اپراتور می‌ماند
 * (`waitForCaptchaResolution`)؛ اگر حل شد ادامه می‌دهد، اگر رد شد یا وقت
 * تمام شد فهرست خالی برمی‌گرداند (این بارکد از مسیر گوگل رد می‌شود).
 */
export async function searchGoogleForDomains(barcode: string, maxResults = 10): Promise<string[]> {
  const cookies = (await scraperSessionStore.load('google.com').catch(() => null)) ?? undefined;
  return withPage(
    async (page) => {
      // فقط media/tracker بلاک می‌شود — برخلاف google-images.ts، اینجا
      // stylesheet/font را عمداً بلاک نمی‌کنیم: اگر به CAPTCHA برسیم، صفحه
      // باید برای اپراتور در viewer قابل‌کلیک/خوانا باشد (چک‌باکس reCAPTCHA
      // بدون CSS اصلاً دیده نمی‌شود).
      await page.route('**/*', (route) => {
        const req = route.request();
        if (req.resourceType() === 'media' || BLOCKED_ROUTE_DOMAINS.some((d) => req.url().includes(d))) {
          return route.abort();
        }
        return route.continue();
      });

      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(barcode)}&gl=ir&hl=fa&num=20`;
      await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 15_000 });
      await page.waitForTimeout(1500);

      const bodyText = await page.evaluate(() => document.body?.innerText ?? '').catch(() => '');
      if (looksLikeGoogleCaptcha(page.url(), bodyText)) {
        const outcome = await waitForCaptchaResolution(page, barcode);
        if (outcome === 'skipped') return [];
        await page.waitForTimeout(1000);
      } else {
        // بدون کپچا هم رد شدیم — کوکی‌های تازهٔ همین بازدید (NID/SIDCC و
        // مشابه) را ذخیره می‌کنیم تا اعتماد رفته‌رفته جمع شود، نه فقط بعد
        // از حل کپچا.
        await persistGoogleCookies(page);
      }

      const hrefs = await extractResultHrefs(page);
      return extractDomainsFromResultHrefs(hrefs, maxResults);
    },
    {
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      cookies,
    },
  );
}
