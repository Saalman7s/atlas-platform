/** Pure helpers ported from digikala_fetcher.py. */

/** Filters Bertina web-search results for an actual Digikala *product* link (not search/category pages). */
export function isDigikalaProductUrl(url: string): boolean {
  const low = url.toLowerCase();
  return (
    low.includes('digikala.com') &&
    (low.includes('/product/') || low.includes('/dkp-')) &&
    !low.includes('/search/') &&
    !low.includes('/category-')
  );
}

/** Recursively walks a Digikala `__NEXT_DATA__` payload for product image URLs. Port of `find_images_in_json`. */
export function findImagesInNextData(obj: unknown, images: string[] = []): string[] {
  if (obj && typeof obj === 'object') {
    if (Array.isArray(obj)) {
      for (const item of obj) findImagesInNextData(item, images);
    } else {
      for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
        if ((key === 'url' || key === 'src') && typeof value === 'string') {
          if (value.includes('dkstatics-public.digikala.com/digikala-products')) {
            const cleanUrl = value.includes('?') ? value.split('?')[0] : value;
            if (!images.includes(cleanUrl)) images.push(cleanUrl);
          }
        } else {
          findImagesInNextData(value, images);
        }
      }
    }
  }
  return images;
}

/** HTML-regex fallback when `__NEXT_DATA__` isn't found/parseable. Port of the method-2 fallback in `_extract_digikala_images_from_page`. */
export function extractImagesFromHtml(html: string): string[] {
  const pattern = /https:\/\/dkstatics-public\.digikala\.com\/digikala-products\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)/g;
  const images: string[] = [];
  for (const m of html.matchAll(pattern)) {
    if (!images.includes(m[0])) images.push(m[0]);
  }
  return images;
}
