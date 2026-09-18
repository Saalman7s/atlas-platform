import {
  isValidImg,
  getBestSizeUrl,
  extractWcImages,
  extractPhpImages,
  hasNoResultsMarker,
  isDuplicateAcrossBarcodes,
  type SeenUrls,
} from './iranian-core';

describe('isValidImg', () => {
  it('requires an image extension and rejects blacklisted/small thumbnails', () => {
    expect(isValidImg('https://x.com/a.jpg')).toBe(true);
    expect(isValidImg('https://x.com/a.txt')).toBe(false);
    expect(isValidImg('https://x.com/logo.jpg')).toBe(false);
    expect(isValidImg('https://x.com/a-150x150.jpg')).toBe(false);
    expect(isValidImg('https://x.com/a-600x600.jpg')).toBe(true);
  });
});

describe('getBestSizeUrl', () => {
  it('strips wordpress thumbnail size suffix', () => {
    expect(getBestSizeUrl('https://x.com/wp-content/uploads/2024/01/a-300x300.jpg')).toBe(
      'https://x.com/wp-content/uploads/2024/01/a.jpg',
    );
    expect(getBestSizeUrl('https://x.com/a.jpg')).toBe('https://x.com/a.jpg');
  });
});

describe('extractWcImages', () => {
  const domain = 'shop.ir';

  it('returns [] when barcode is required but absent from html', () => {
    expect(extractWcImages('<html></html>', domain, '123456789')).toEqual([]);
  });

  it('extracts og:image from a single product page', () => {
    const html = `
      <html>
      <link rel="canonical" href="https://shop.ir/product/x">
      <meta property="og:image" content="https://shop.ir/wp-content/uploads/2024/01/photo-600x600.jpg">
      <div class="single-product"></div>
      </html>
    `;
    const results = extractWcImages(html, domain);
    expect(results).toHaveLength(1);
    expect(results[0].url).toBe('https://shop.ir/wp-content/uploads/2024/01/photo.jpg');
    expect(results[0].productUrl).toBe('https://shop.ir/product/x');
  });

  it('marks results ambiguous when a search page lists multiple distinct products', () => {
    const html = `
      <a href="https://shop.ir/product/a">a</a>
      <img src="https://shop.ir/wp-content/uploads/2024/01/a-300x300.jpg">
      <a href="https://shop.ir/product/b">b</a>
      <img src="https://shop.ir/wp-content/uploads/2024/01/b-300x300.jpg">
    `;
    const results = extractWcImages(html, domain);
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.ambiguous)).toBe(true);
  });
});

describe('extractPhpImages', () => {
  it('extracts direct image matches under the configured image dir', () => {
    const html = `
      <a href="https://shop.ir/index.php?p=product&id=1">link</a>
      <img src="https://shop.ir/Opitures/photo1.jpg">
    `;
    const results = extractPhpImages(html, 'shop.ir', '', 'Opitures');
    expect(results).toHaveLength(1);
    expect(results[0].url).toBe('https://shop.ir/Opitures/photo1.jpg');
  });
});

describe('hasNoResultsMarker', () => {
  it('detects a known no-result marker', () => {
    expect(hasNoResultsMarker('<div>هیچ محصولی پیدا نشد</div>')).toBe(true);
    expect(hasNoResultsMarker('<img src="img/goods/_0.png">')).toBe(true);
  });

  it('returns false for a normal result page', () => {
    expect(hasNoResultsMarker('<div class="single-product">...</div>')).toBe(false);
  });

  it('still fires even when the page happens to echo the searched barcode', () => {
    // sabad.online's product.php?product=<barcode> echoes the barcode back
    // into the page even on a miss (e.g. "no photo" sentinel image) — the
    // marker check must not be defeated by that echo.
    const html = '<input value="6260000000000"><img src="img/goods/_0.png">';
    expect(html.includes('6260000000000')).toBe(true);
    expect(hasNoResultsMarker(html)).toBe(true);
  });
});

describe('isDuplicateAcrossBarcodes', () => {
  it('does not flag the first sighting of a url', () => {
    const seen: SeenUrls = new Map();
    expect(isDuplicateAcrossBarcodes(seen, 'https://x.com/a.jpg', '111')).toBe(false);
  });

  it('does not flag repeats for the same barcode', () => {
    const seen: SeenUrls = new Map();
    isDuplicateAcrossBarcodes(seen, 'https://x.com/a.jpg', '111');
    expect(isDuplicateAcrossBarcodes(seen, 'https://x.com/a.jpg', '111')).toBe(false);
  });

  it('flags the same exact url reused for a different barcode', () => {
    const seen: SeenUrls = new Map();
    isDuplicateAcrossBarcodes(seen, 'https://x.com/banner.jpg', '111');
    expect(isDuplicateAcrossBarcodes(seen, 'https://x.com/banner.jpg', '222')).toBe(true);
  });

  it('treats distinct urls independently', () => {
    const seen: SeenUrls = new Map();
    isDuplicateAcrossBarcodes(seen, 'https://x.com/a.jpg', '111');
    expect(isDuplicateAcrossBarcodes(seen, 'https://x.com/b.jpg', '222')).toBe(false);
  });
});
