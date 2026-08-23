/** Pure text/JSON extraction helpers ported from bertina_fetcher.py. */

export type BertinaImageResult = { image: string; url: string; title: string };

const SELENIUM_IMG_BLACKLIST = [
  'logo', 'icon', 'banner', 'adservice', 'yektanet', 'mediaad', 'pixel', 'tracking', 'star-', '.svg',
];

/** Port of the inline blacklist filter inside `_extract_images_with_selenium`. */
export function isBlacklistedImageSrc(src: string): boolean {
  const low = src.toLowerCase();
  return SELENIUM_IMG_BLACKLIST.some((p) => low.includes(p));
}

/** Extracts the raw JSON payloads out of Next.js `self.__next_f.push([...])` script blocks. */
function extractNextPushBlocks(html: string): unknown[][] {
  const blocks: unknown[][] = [];
  const pushPattern = /self\.__next_f\.push\(\[(.*?)\]\)/gs;
  for (const m of html.matchAll(pushPattern)) {
    try {
      const parsed = JSON.parse(`[${m[1]}]`) as unknown[];
      if (parsed.length >= 2) blocks.push(parsed);
    } catch {
      // ignore malformed blocks, same as Python's bare except
    }
  }
  return blocks;
}

/** Port of `search_bertina_web`'s URL-extraction half — given the response HTML, returns external site URLs. */
export function parseBertinaWebUrls(html: string, maxResults: number): string[] {
  const urls: string[] = [];
  for (const parts of extractNextPushBlocks(html)) {
    const content = String(parts[1] ?? '');
    for (const m of content.matchAll(/"url":"(https?:\/\/[^"]+)"/g)) {
      const u = m[1];
      if (!urls.includes(u) && !u.includes('bertina.ir')) {
        urls.push(u);
        if (urls.length >= maxResults) return urls;
      }
    }
  }
  return urls.slice(0, maxResults);
}

/** Port of `search_bertina_images`'s parsing half — given the response HTML, returns image/page/title triples. */
export function parseBertinaImages(html: string, maxResults: number): BertinaImageResult[] {
  if (html.includes('احراز هویت برای جستجوی تصویر')) return [];

  const images: BertinaImageResult[] = [];
  for (const parts of extractNextPushBlocks(html)) {
    const content = String(parts[1] ?? '');
    const imgUrls = [...content.matchAll(/"image":"(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
    const pageUrls = [...content.matchAll(/"url":"(https?:\/\/[^"]+)"/g)].map((m) => m[1]);
    const titles = [...content.matchAll(/"title":"([^"]+)"/g)].map((m) => m[1]);

    for (let i = 0; i < imgUrls.length; i++) {
      const imgUrl = imgUrls[i];
      if (images.some((x) => x.image === imgUrl)) continue;
      images.push({ image: imgUrl, url: pageUrls[i] ?? '', title: titles[i] ?? '' });
      if (images.length >= maxResults) return images;
    }
  }
  return images.slice(0, maxResults);
}
