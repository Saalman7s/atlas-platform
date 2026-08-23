import {
  isIranianBarcode,
  isValidBarcode,
  isFakeImage,
  extractImageUrls,
  extractThumbnailUrls,
  sortUrlsByPriority,
  isGood,
  isPreferred,
  detectSource,
  extensionForUrl,
} from './dispatcher-core';

describe('isIranianBarcode', () => {
  it('detects the 626 prefix', () => {
    expect(isIranianBarcode('6260123456789')).toBe(true);
    expect(isIranianBarcode('0123456789')).toBe(false);
  });
});

describe('isValidBarcode', () => {
  it('requires at least 8 digits', () => {
    expect(isValidBarcode('12345678')).toBe(true);
    expect(isValidBarcode('1234567')).toBe(false);
    expect(isValidBarcode('123-456-78')).toBe(true);
  });
});

describe('isFakeImage', () => {
  it('flags known placeholder patterns', () => {
    expect(isFakeImage('https://x.com/darhalakasi.jpg')).toBe(true);
    expect(isFakeImage('https://x.com/no-image.png')).toBe(true);
    expect(isFakeImage('https://x.com/real-product.jpg')).toBe(false);
  });
});

describe('extractImageUrls', () => {
  it('extracts imgres imgurl and filters google/gstatic/fake urls', () => {
    const html = `
      <a href="/imgres?imgurl=https%3A%2F%2Fshop.ir%2Fp.jpg&imgrefurl=x">a</a>
      <a href="/imgres?imgurl=https%3A%2F%2Fencrypted-tbn0.gstatic.com%2Fx&imgrefurl=x">b</a>
      ["https://shop.ir/other.png",100,100]
    `;
    const urls = extractImageUrls(html);
    expect(urls).toContain('https://shop.ir/p.jpg');
    expect(urls).toContain('https://shop.ir/other.png');
    expect(urls.some((u) => u.includes('gstatic.com'))).toBe(false);
  });
});

describe('extractThumbnailUrls', () => {
  it('extracts encrypted-tbn thumbnail urls', () => {
    // Ported faithfully from Python's `_extract_thumbnail_urls`: the first
    // (quoted, \u-escaped) pattern and the second (unquoted, raw) pattern
    // both scan the whole HTML independently, so a URL matching both forms
    // legitimately appears twice — once decoded, once in its raw form. This
    // is the original's actual behavior, not a bug introduced by the port.
    const html = '"https://encrypted-tbn0.gstatic.com/images?q=abc\\u0026x=1"';
    const thumbs = extractThumbnailUrls(html);
    expect(thumbs).toEqual([
      'https://encrypted-tbn0.gstatic.com/images?q=abc&x=1',
      'https://encrypted-tbn0.gstatic.com/images?q=abc',
    ]);
  });
});

describe('sortUrlsByPriority', () => {
  it('puts iranian domains first, blocked foreign last, drops fake images', () => {
    const urls = [
      'https://amazon.com/a.jpg',
      'https://digikala.com/b.jpg',
      'https://random.com/c.jpg',
      'https://x.com/darhalakasi.jpg',
    ];
    const sorted = sortUrlsByPriority(urls);
    expect(sorted).toEqual(['https://digikala.com/b.jpg', 'https://random.com/c.jpg', 'https://amazon.com/a.jpg']);
  });
});

describe('isGood / isPreferred', () => {
  it('rejects small or too-elongated images', () => {
    expect(isGood(400, 400)).toBe(true);
    expect(isGood(300, 300)).toBe(false);
    expect(isGood(400, 700)).toBe(false);
  });
  it('preferred is a stricter square-ish large-size bar', () => {
    expect(isPreferred(600, 600)).toBe(true);
    expect(isPreferred(600, 800)).toBe(false);
    expect(isPreferred(400, 400)).toBe(false);
  });
});

describe('detectSource', () => {
  it('maps known domains, defaults to google', () => {
    expect(detectSource('https://torob.com/p/1')).toBe('torob');
    expect(detectSource('https://dkstatics-public.digikala.com/x.jpg')).toBe('digikala');
    expect(detectSource('https://random-shop.ir/x.jpg')).toBe('google');
  });
});

describe('extensionForUrl', () => {
  it('picks extension by substring match, defaults to jpg', () => {
    expect(extensionForUrl('https://x.com/a.png?q=1')).toBe('.png');
    expect(extensionForUrl('https://x.com/a.webp')).toBe('.webp');
    expect(extensionForUrl('https://x.com/a.jpeg')).toBe('.jpg');
  });
});
