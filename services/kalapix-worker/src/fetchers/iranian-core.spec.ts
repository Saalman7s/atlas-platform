import { isValidImg, getBestSizeUrl, extractWcImages, extractPhpImages } from './iranian-core';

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
