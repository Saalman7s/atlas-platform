import {
  isIndexStale,
  lookupBarcode,
  mergeIndexes,
  normalizeBarcode,
  parseShopifyCatalogPage,
  parseWooCatalogPage,
  type DomainCatalogIndex,
} from './catalog-index-core';

describe('normalizeBarcode', () => {
  it('accepts 8–14 digit codes and trims whitespace', () => {
    expect(normalizeBarcode(' 6261111133302 ')).toBe('6261111133302');
    expect(normalizeBarcode('12345678')).toBe('12345678');
  });

  it('rejects everything that is not a plausible barcode', () => {
    // اینها همان زباله‌ای‌اند که پایلوت‌های قبلی یاد گرفتند رد کنند.
    expect(normalizeBarcode('')).toBeNull();
    expect(normalizeBarcode(null)).toBeNull();
    expect(normalizeBarcode(undefined)).toBeNull();
    expect(normalizeBarcode('1234567')).toBeNull();
    expect(normalizeBarcode('SKU-123456789')).toBeNull();
    expect(normalizeBarcode('123456789012345')).toBeNull();
  });
});

describe('parseWooCatalogPage', () => {
  it('indexes products that have both a barcode-shaped sku and a valid image', () => {
    const entries = parseWooCatalogPage(
      [
        { sku: '6261111133302', permalink: 'https://shop.ir/p/1', images: [{ src: 'https://shop.ir/i/a.jpg' }] },
        { sku: '6261111133319', permalink: 'https://shop.ir/p/2', images: [{ src: 'https://shop.ir/i/b.png' }] },
      ],
      'shop.ir',
    );
    expect(entries).toEqual([
      { barcode: '6261111133302', productUrl: 'https://shop.ir/p/1', imageUrls: ['https://shop.ir/i/a.jpg'], name: '' },
      { barcode: '6261111133319', productUrl: 'https://shop.ir/p/2', imageUrls: ['https://shop.ir/i/b.png'], name: '' },
    ]);
  });

  it('skips the two real shapes seen in the live wecobox page: no sku, and no images', () => {
    const entries = parseWooCatalogPage(
      [
        { sku: '', permalink: 'https://shop.ir/p/1', images: [{ src: 'https://shop.ir/i/a.jpg' }] },
        { sku: '6261111133302', permalink: 'https://shop.ir/p/2', images: [] },
        { sku: '6261111133319', permalink: 'https://shop.ir/p/3', images: [{ src: 'https://shop.ir/i/c.jpg' }] },
      ],
      'shop.ir',
    );
    expect(entries.map((e) => e.barcode)).toEqual(['6261111133319']);
  });

  it('drops images that fail the shared isValidImg rules and dedups the rest', () => {
    const entries = parseWooCatalogPage(
      [
        {
          sku: '6261111133302',
          permalink: 'https://shop.ir/p/1',
          images: [
            { src: 'https://shop.ir/i/logo.svg' },
            { src: 'https://shop.ir/i/tiny-100x100.jpg' },
            { src: 'https://shop.ir/i/real.jpg' },
            { src: 'https://shop.ir/i/real.jpg' },
          ],
        },
      ],
      'shop.ir',
    );
    expect(entries[0]!.imageUrls).toEqual(['https://shop.ir/i/real.jpg']);
  });

  it('falls back to the domain root when a product has no permalink', () => {
    const entries = parseWooCatalogPage([{ sku: '6261111133302', images: [{ src: 'https://shop.ir/i/a.jpg' }] }], 'shop.ir');
    expect(entries[0]!.productUrl).toBe('https://shop.ir');
  });
});

describe('parseShopifyCatalogPage', () => {
  it('indexes every distinct variant barcode of a product against that product images', () => {
    const entries = parseShopifyCatalogPage(
      {
        products: [
          {
            handle: 'thing',
            images: [{ src: 'https://shop.com/i/a.jpg' }, { src: 'https://shop.com/i/b.jpg' }],
            variants: [{ barcode: '6261111133302' }, { barcode: '6261111133319' }, { barcode: '6261111133302' }],
          },
        ],
      },
      'shop.com',
    );
    expect(entries).toHaveLength(2);
    expect(entries.map((e) => e.barcode)).toEqual(['6261111133302', '6261111133319']);
    expect(entries[0]!.productUrl).toBe('https://shop.com/products/thing');
    expect(entries[0]!.imageUrls).toEqual(['https://shop.com/i/a.jpg', 'https://shop.com/i/b.jpg']);
  });

  it('skips products with no images and variants with no usable barcode', () => {
    const entries = parseShopifyCatalogPage(
      {
        products: [
          { handle: 'no-images', images: [], variants: [{ barcode: '6261111133302' }] },
          { handle: 'no-barcode', images: [{ src: 'https://shop.com/i/a.jpg' }], variants: [{ barcode: null }, { barcode: 'ABC' }] },
        ],
      },
      'shop.com',
    );
    expect(entries).toEqual([]);
  });

  it('tolerates a page with no products array', () => {
    expect(parseShopifyCatalogPage({}, 'shop.com')).toEqual([]);
  });
});

describe('mergeIndexes / lookupBarcode', () => {
  const index = (domain: string, barcode: string): DomainCatalogIndex => ({
    domain,
    platform: 'woocommerce',
    fetchedAt: new Date().toISOString(),
    pagesFetched: 1,
    pagesTotal: 1,
    truncated: false,
    productsSeen: 1,
    entries: [{ barcode, productUrl: `https://${domain}/p/1`, imageUrls: [`https://${domain}/i/a.jpg`], name: 'a product' }],
  });

  it('keeps input order so the caller can put trusted domains first', () => {
    const merged = mergeIndexes([index('trusted.ir', '6261111133302'), index('probation.ir', '6261111133302')]);
    expect(lookupBarcode(merged, '6261111133302')?.domain).toBe('trusted.ir');
  });

  it('returns every image of the winning domain in ImageResult shape', () => {
    const merged = mergeIndexes([index('shop.ir', '6261111133302')]);
    expect(lookupBarcode(merged, '6261111133302')?.results).toEqual([
      { url: 'https://shop.ir/i/a.jpg', productUrl: 'https://shop.ir/p/1', source: 'shop.ir' },
    ]);
  });

  it('returns null for a barcode no indexed domain carries', () => {
    const merged = mergeIndexes([index('shop.ir', '6261111133302')]);
    expect(lookupBarcode(merged, '9999999999999')).toBeNull();
  });
});

describe('isIndexStale', () => {
  const at = (iso: string): DomainCatalogIndex => ({
    domain: 'shop.ir', platform: 'woocommerce', fetchedAt: iso,
    pagesFetched: 1, pagesTotal: 1, truncated: false, productsSeen: 0, entries: [],
  });
  const now = Date.parse('2026-09-19T12:00:00.000Z');
  const day = 24 * 60 * 60 * 1000;

  it('is fresh inside the TTL and stale outside it', () => {
    expect(isIndexStale(at('2026-09-19T06:00:00.000Z'), 7 * day, now)).toBe(false);
    expect(isIndexStale(at('2026-09-01T12:00:00.000Z'), 7 * day, now)).toBe(true);
  });

  it('treats an unparseable timestamp as stale rather than trusting it', () => {
    expect(isIndexStale(at('not a date'), 7 * day, now)).toBe(true);
  });
});

describe('catalog entries carry the shop product name', () => {
  it('keeps the woo product name so a domain can be name-validated later', () => {
    const entries = parseWooCatalogPage(
      [{ sku: '6261111133302', name: 'جو پوست کنده گلها 300 گرم', permalink: 'https://shop.ir/p/1', images: [{ src: 'https://shop.ir/i/a.jpg' }] }],
      'shop.ir',
    );
    expect(entries[0]!.name).toBe('جو پوست کنده گلها 300 گرم');
  });

  it('keeps the shopify product title on every variant barcode of that product', () => {
    const entries = parseShopifyCatalogPage(
      {
        products: [
          {
            handle: 'thing',
            title: 'Hulled Barley 300g',
            images: [{ src: 'https://shop.com/i/a.jpg' }],
            variants: [{ barcode: '6261111133302' }, { barcode: '6261111133319' }],
          },
        ],
      },
      'shop.com',
    );
    expect(entries.map((e) => e.name)).toEqual(['Hulled Barley 300g', 'Hulled Barley 300g']);
  });

  it('falls back to an empty name rather than dropping the entry', () => {
    const entries = parseWooCatalogPage([{ sku: '6261111133302', images: [{ src: 'https://shop.ir/i/a.jpg' }] }], 'shop.ir');
    expect(entries[0]!.name).toBe('');
  });
});
