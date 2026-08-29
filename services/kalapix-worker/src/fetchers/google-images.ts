import type { Page } from 'playwright';
import { withPage } from '@atlas/scraper';
import { isValidImageUrl } from './google-images-core';
import { scraperSessionStore } from '../scraper-sessions';

const BLOCKED_ROUTE_DOMAINS = [
  'doubleclick.net', 'google-analytics.com', 'googletagmanager.com', 'facebook.com', 'twitter.com',
];

async function extractGoogleImageUrls(page: Page): Promise<string[]> {
  try {
    await page.waitForSelector('img[src]', { timeout: 5000 });
  } catch {
    // best-effort — proceed with whatever rendered
  }

  const urls: string[] = [];

  const imgSrcs = await page.$$eval('img[src]', (imgs) => imgs.map((img) => img.getAttribute('src') ?? ''));
  for (const src of imgSrcs) {
    if (src.startsWith('http') && !src.includes('encrypted-tbn')) urls.push(src);
  }

  const hrefs = await page.$$eval('a[href*="/imgres?"]', (links) => links.map((a) => a.getAttribute('href') ?? ''));
  for (const href of hrefs) {
    const match = href.match(/imgurl=([^&]+)/);
    if (match) {
      const url = decodeURIComponent(match[1]);
      if (url.startsWith('http')) urls.push(url);
    }
  }

  const seen = new Set<string>();
  const filtered: string[] = [];
  for (const url of urls) {
    if (!seen.has(url) && isValidImageUrl(url)) {
      seen.add(url);
      filtered.push(url);
    }
  }
  return filtered;
}

/**
 * Playwright-driven Google Images search — port of
 * `playwright_fetcher.search_google_images_playwright`, the only path
 * `image_dispatcher.py` actually calls (the plain-`requests` fallback that
 * used to live alongside it in `image_dispatcher._get_session()` relied on
 * a mounted Firefox cookie jar, which this migration replaces with
 * `scraperSessionStore` — seeded via kalapix-api's admin reset/reseed
 * endpoint if Google starts blocking cookie-less requests).
 */
export async function searchGoogleImagesPlaywright(query: string, maxResults = 10): Promise<string[]> {
  try {
    const cookies = (await scraperSessionStore.load('google.com').catch(() => null)) ?? undefined;
    return await withPage(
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

        const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}&udm=2&gl=ir&hl=fa`;
        await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 15_000 });
        await page.waitForTimeout(2000);

        return (await extractGoogleImageUrls(page)).slice(0, maxResults);
      },
      {
        userAgent:
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        cookies,
      },
    );
  } catch {
    return [];
  }
}
