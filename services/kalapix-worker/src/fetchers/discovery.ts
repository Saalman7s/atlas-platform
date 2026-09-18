import type { Page } from 'playwright';
import { withPage } from '@atlas/scraper';
import { extractDomainsFromResultHrefs, looksLikeGoogleCaptcha } from './discovery-core';
import { scraperSessionStore } from '../scraper-sessions';

const BLOCKED_ROUTE_DOMAINS = [
  'doubleclick.net', 'google-analytics.com', 'googletagmanager.com', 'facebook.com', 'twitter.com',
];

/**
 * گوگل CAPTCHA/صفحهٔ تعامل نشان داد — این خطا هرگز نباید حل شود، فقط باید
 * حلقهٔ کشف را متوقف و به کاربر گزارش کند (طبق قید صریح کار).
 */
export class GoogleCaptchaDetectedError extends Error {
  constructor() {
    super('گوگل صفحهٔ CAPTCHA/تعامل نشان داد — حلقهٔ کشف باید همین‌جا متوقف شود.');
    this.name = 'GoogleCaptchaDetectedError';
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
 * جست‌وجوی وب معمولی گوگل (نه جست‌وجوی تصویر — بدون `udm=2`) برای یک بارکد،
 * و استخراج فقط دامنهٔ نتایج — گام ۱ حلقهٔ کشف
 * (docs/kalapix/IMAGE_COVERAGE_STRATEGY.md §۴). فراخوان مسئول
 * throttle‌کردن بین بارکدهاست (این تابع خودش RateLimiter ندارد چون قرار
 * است حداکثر یک بار به‌ازای هر بارکد صدا زده شود، نه به‌ازای هر دامنه).
 *
 * روی CAPTCHA هرگز حل نمی‌کند — `GoogleCaptchaDetectedError` پرتاب می‌کند
 * تا فراخوان کل اجرا را متوقف و گزارش کند.
 */
export async function searchGoogleForDomains(barcode: string, maxResults = 10): Promise<string[]> {
  const cookies = (await scraperSessionStore.load('google.com').catch(() => null)) ?? undefined;
  return withPage(
    async (page) => {
      await page.route('**/*', (route) => {
        const req = route.request();
        if (
          ['font', 'media', 'stylesheet'].includes(req.resourceType()) ||
          BLOCKED_ROUTE_DOMAINS.some((d) => req.url().includes(d))
        ) {
          return route.abort();
        }
        return route.continue();
      });

      const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(barcode)}&gl=ir&hl=fa&num=20`;
      await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 15_000 });
      await page.waitForTimeout(1500);

      const bodyText = await page.evaluate(() => document.body?.innerText ?? '').catch(() => '');
      if (looksLikeGoogleCaptcha(page.url(), bodyText)) {
        throw new GoogleCaptchaDetectedError();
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
