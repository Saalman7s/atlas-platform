import { withPage, sleep } from '@atlas/scraper';
import { searchBertinaWeb } from './bertina';
import { isDigikalaProductUrl, findImagesInNextData, extractImagesFromHtml } from './digikala-core';

const BLOCKED_URL_PATTERNS = [
  'google-analytics.com', 'googletagmanager.com', 'facebook.com', 'doubleclick.net',
  'analytics', 'tracking', 'ads', 'cdn.jsdelivr.net', 'unpkg.com',
];

/**
 * Digikala is intentionally dormant — see docs/kalapix/ROADMAP.md phase 7
 * entry. `image_dispatcher.search_multi` had this path commented out
 * ("Selenium نیاز دارد و کند است" — needs Selenium and is slow); Google's
 * name-search fallback already surfaces Digikala thumbnails and the
 * Bertina-relay chain below is a multi-hop, multi-retry lookup. Ported so
 * the capability exists, gated off by default.
 */
export function isDigikalaFetcherEnabled(): boolean {
  return process.env['SCRAPER_ENABLE_DIGIKALA'] === 'true';
}

/** Playwright port of `_extract_digikala_images_from_page` (was Selenium + CDP `Network.setBlockedURLs`). */
async function extractDigikalaImagesFromPage(url: string): Promise<string[]> {
  try {
    return await withPage(async (page) => {
      await page.route('**/*', (route) => {
        const reqUrl = route.request().url();
        if (BLOCKED_URL_PATTERNS.some((p) => reqUrl.includes(p))) return route.abort();
        return route.continue();
      });

      await page.goto(url, { timeout: 8000 });
      await sleep(1000);

      let images: string[] = [];
      try {
        const nextDataText = await page.locator('#__NEXT_DATA__').textContent({ timeout: 3000 });
        if (nextDataText) {
          const data = JSON.parse(nextDataText);
          images = findImagesInNextData(data);
        }
      } catch {
        // fall through to HTML regex below
      }

      if (images.length === 0) {
        try {
          images = extractImagesFromHtml(await page.content());
        } catch {
          images = [];
        }
      }

      return images;
    });
  } catch {
    return [];
  }
}

/** Port of `search_digikala_via_bertina` — relays through Bertina's web search to find a Digikala product link. */
export async function searchDigikalaViaBertina(
  productName: string,
  maxResults = 5,
  maxRetries = 3,
  retryDelayMs = 5000,
): Promise<string[]> {
  if (!isDigikalaFetcherEnabled() || !productName) return [];

  let digikalaUrl: string | null = null;
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const bertinaResults = await searchBertinaWeb(productName, 10);
      digikalaUrl = bertinaResults.find(isDigikalaProductUrl) ?? null;
      if (digikalaUrl) break;
    } catch {
      // retry below
    }
    if (attempt < maxRetries - 1) await sleep(retryDelayMs);
  }

  if (!digikalaUrl) return [];

  let images: string[] = [];
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      images = await extractDigikalaImagesFromPage(digikalaUrl);
      if (images.length) break;
    } catch {
      // retry below
    }
    if (attempt < 1) await sleep(2000);
  }

  return images.slice(0, maxResults);
}
