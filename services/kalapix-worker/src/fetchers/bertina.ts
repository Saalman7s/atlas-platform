import type { Page } from 'playwright';
import { withPage, DEFAULT_USER_AGENT } from '@atlas/scraper';
import { parseBertinaWebUrls, parseBertinaImages, isBlacklistedImageSrc, type BertinaImageResult } from './bertina-core';
import { scraperSessionStore } from '../scraper-sessions';

const HEADERS: Record<string, string> = {
  'User-Agent': DEFAULT_USER_AGENT,
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'fa-IR,fa;q=0.9,en;q=0.5',
};
const SEARCH_TIMEOUT_MS = 30_000;

async function fetchBertinaSearch(query: string, type?: 'images'): Promise<string | null> {
  try {
    const url = new URL('https://search.bertina.ir/search');
    url.searchParams.set('q', query);
    if (type) url.searchParams.set('type', type);
    const headers = { ...HEADERS };
    const cookies = await scraperSessionStore.load('bertina.ir').catch(() => null);
    if (cookies?.length) {
      headers['Cookie'] = cookies.map((c) => `${c.name}=${c.value}`).join('; ');
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), SEARCH_TIMEOUT_MS);
    try {
      const resp = await fetch(url.toString(), { headers, signal: controller.signal });
      if (resp.status !== 200) return null;
      return await resp.text();
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return null;
  }
}

/** Web search — finds external product-page URLs (Digikala, Havand, ...) via Bertina. Port of `search_bertina_web`. */
export async function searchBertinaWeb(query: string, maxResults = 10): Promise<string[]> {
  const html = await fetchBertinaSearch(query);
  if (!html) return [];
  return parseBertinaWebUrls(html, maxResults);
}

/**
 * Image search — needs an authenticated Bertina session, seeded into
 * `scraperSessionStore` for domain `bertina.ir` via kalapix-api's admin
 * reset/reseed endpoint; falls back to `[]` (not to web search) if no
 * session is stored, same as Python. Port of `search_bertina_images`.
 */
export async function searchBertinaImages(query: string, maxResults = 10): Promise<BertinaImageResult[]> {
  const html = await fetchBertinaSearch(query, 'images');
  if (!html) return [];
  return parseBertinaImages(html, maxResults);
}

/**
 * Selenium→Playwright port of `_extract_images_with_selenium`: renders a
 * JS-heavy product page and pulls candidate image URLs from `<img>` tags
 * and og:image/twitter:image meta tags.
 */
async function extractImagesWithPlaywright(url: string): Promise<string[]> {
  try {
    return await withPage(async (page: Page) => {
      await page.goto(url, { timeout: 5000 });
      await page.waitForTimeout(1000);

      const imgSrcs = await page.$$eval('img', (imgs) =>
        imgs.map((img) => img.getAttribute('src') ?? img.getAttribute('data-src') ?? ''),
      );
      const images = imgSrcs.filter((src) => src.startsWith('http') && src.length > 50 && !isBlacklistedImageSrc(src));

      const metaContents = await page.$$eval('meta', (metas) =>
        metas
          .filter((m) => ['og:image', 'twitter:image'].includes(m.getAttribute('property') ?? m.getAttribute('name') ?? ''))
          .map((m) => m.getAttribute('content') ?? ''),
      );
      for (const content of metaContents) {
        if (content.startsWith('http') && !content.toLowerCase().includes('logo') && !content.toLowerCase().includes('.svg')) {
          images.push(content);
        }
      }

      return [...new Set(images)].slice(0, 5);
    });
  } catch {
    return [];
  }
}

/** Combined web+image search — port of `search_bertina`. */
export async function searchBertina(query: string, maxResults = 10): Promise<string[]> {
  const webUrls = (await searchBertinaWeb(query, 10)).filter((u) => !u.includes('torob.com') && !u.includes('wecobox.com'));

  const imageUrls: string[] = [];
  for (const siteUrl of webUrls) {
    if (imageUrls.length >= maxResults) break;
    const imgs = await extractImagesWithPlaywright(siteUrl);
    for (const img of imgs) {
      if (!imageUrls.includes(img)) {
        imageUrls.push(img);
        if (imageUrls.length >= maxResults) return imageUrls;
      }
    }
  }
  return imageUrls;
}
