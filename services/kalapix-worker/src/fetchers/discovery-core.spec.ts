import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  extractDomainsFromBertinaHtml,
  extractDomainsFromResultHrefs,
  isProbableStorefrontHost,
  looksLikeGoogleCaptcha,
  resolveResultHostname,
} from './discovery-core';

describe('isProbableStorefrontHost', () => {
  it('rejects known non-storefront platforms', () => {
    expect(isProbableStorefrontHost('www.facebook.com')).toBe(false);
    expect(isProbableStorefrontHost('m.youtube.com')).toBe(false);
    expect(isProbableStorefrontHost('fa.wikipedia.org')).toBe(false);
    expect(isProbableStorefrontHost('www.amazon.de')).toBe(false);
  });

  it('accepts an arbitrary storefront-looking domain', () => {
    expect(isProbableStorefrontHost('example-shop.de')).toBe(true);
  });
});

describe('resolveResultHostname', () => {
  it('resolves a direct https href', () => {
    expect(resolveResultHostname('https://www.example-shop.de/product/123')).toBe('example-shop.de');
  });

  it('resolves a legacy /url?q= redirect href', () => {
    expect(resolveResultHostname('/url?q=https://shop.example.com/p/1&sa=U')).toBe('shop.example.com');
  });

  it('returns null for a malformed href', () => {
    expect(resolveResultHostname('not a url')).toBeNull();
  });
});

describe('extractDomainsFromResultHrefs', () => {
  it('dedups, strips www, filters non-storefront hosts, and caps at maxResults', () => {
    const hrefs = [
      'https://www.facebook.com/somepage',
      'https://www.example-shop.de/product/1',
      'https://example-shop.de/product/2',
      '/url?q=https://another-store.com/p&sa=U',
      'https://third-store.ir/x',
    ];
    expect(extractDomainsFromResultHrefs(hrefs, 2)).toEqual(['example-shop.de', 'another-store.com']);
  });
});

describe('looksLikeGoogleCaptcha', () => {
  it('detects the /sorry/ interstitial url', () => {
    expect(looksLikeGoogleCaptcha('https://www.google.com/sorry/index?continue=...', '')).toBe(true);
  });

  it('detects the unusual-traffic body text', () => {
    expect(looksLikeGoogleCaptcha('https://www.google.com/search?q=x', 'Our systems have detected unusual traffic from your computer network.')).toBe(true);
  });

  it('is false for a normal results page', () => {
    expect(looksLikeGoogleCaptcha('https://www.google.com/search?q=x', 'some product شامپو results here')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// برتینا — موتور فعلی کشف دامنه
// ---------------------------------------------------------------------------
describe('extractDomainsFromBertinaHtml', () => {
  /**
   * fixture واقعی: پاسخ ذخیره‌شدهٔ search.bertina.ir برای بارکد
   * `195464127452` (۱۴۰۵/۰۶/۲۷). ۷ لینک خارجی دارد؛ `torob.com` باید توسط
   * فیلتر نویز بیفتد و ۶ دامنهٔ فروشگاهی بماند — به همان ترتیب ظاهرشدن.
   */
  const realFixture = (): string =>
    readFileSync(join(__dirname, '__fixtures__', 'bertina-search-195464127452.html'), 'utf-8');

  it('extracts the storefront domains from a real saved bertina response', () => {
    expect(extractDomainsFromBertinaHtml(realFixture(), 50)).toEqual([
      'mobithamkar.ir',
      'greenbrierintl.com',
      'softpple.com',
      'dizoland.com',
      'yamalkala.com',
      'majdmarket.com',
    ]);
  });

  it('drops the price-comparator noise that the same real response carried', () => {
    expect(extractDomainsFromBertinaHtml(realFixture(), 50)).not.toContain('torob.com');
  });

  it('honours maxDomains on the real response', () => {
    expect(extractDomainsFromBertinaHtml(realFixture(), 2)).toEqual(['mobithamkar.ir', 'greenbrierintl.com']);
  });

  it('pulls external hosts out of real-shaped __next_f.push blocks and drops the noise', () => {
    const payload = JSON.stringify(
      '{"results":[' +
        '{"url":"https://www.ishtari.com/p/1","title":"a"},' +
        '{"url":"https://ishtari.com/p/2","title":"b"},' +
        '{"url":"https://rasmio.com/company/x","title":"c"},' +
        '{"url":"https://www.instagram.com/shop","title":"d"},' +
        '{"url":"https://web.barcodeapp.ir/b/1","title":"e"},' +
        '{"url":"https://search.bertina.ir/self","title":"f"},' +
        '{"url":"https://omdesho.ir/product/3","title":"g"}' +
        ']}',
    );
    const html = `<script>self.__next_f.push([1,${payload}])</script>`;
    expect(extractDomainsFromBertinaHtml(html, 10)).toEqual(['ishtari.com', 'omdesho.ir']);
  });

  it('caps the domain count and still dedups across many urls of one host', () => {
    const payload = JSON.stringify(
      '{"results":[' +
        '{"url":"https://shop-a.ir/1"},{"url":"https://shop-a.ir/2"},' +
        '{"url":"https://shop-b.com/1"},{"url":"https://shop-c.ir/1"}' +
        ']}',
    );
    const html = `<script>self.__next_f.push([1,${payload}])</script>`;
    expect(extractDomainsFromBertinaHtml(html, 2)).toEqual(['shop-a.ir', 'shop-b.com']);
  });
});

describe('noise filtering over the real 121-domain discovery measurement', () => {
  const measured = readFileSync(join(__dirname, '__fixtures__', 'bertina-discovered-domains.txt'), 'utf-8')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  it('drops every non-storefront host that the live run actually surfaced', () => {
    const kept = new Set(extractDomainsFromResultHrefs(measured.map((d) => `https://${d}/`), measured.length));
    for (const noisy of [
      'torob.com', 'web.barcodeapp.ir', 'www.aparat.com', 'it.openfoodfacts.org',
      'barcode-list.ru', 'chainabuse.com', 'checkphish.bolster.ai', 'dfpi.ca.gov',
      'www.fedex.com', 'www.ups.com', 'www.ebay.it', 'merkandi.com', 'ble.ir',
      'prices.nedostavka.net',
    ]) {
      expect(kept.has(noisy.replace(/^www\./, ''))).toBe(false);
    }
  });

  it('keeps the real storefronts, including the ones an over-eager substring filter used to eat', () => {
    const kept = new Set(extractDomainsFromResultHrefs(measured.map((d) => `https://${d}/`), measured.length));
    // رگرسیون واقعی: الگوی 'x.com' با includes ی قبلی، 'wecobox.com' را
    // می‌گرفت — یکی از دو دامنهٔ trusted رجیستری.
    expect(kept.has('wecobox.com')).toBe(true);
    for (const shop of ['ishtari.com', 'snapp.market', 'basalam.com', 'omdesho.ir', 'malltina.com']) {
      expect(kept.has(shop)).toBe(true);
    }
  });

  it('keeps the large majority of the measured list — the filter trims noise, it does not gut the list', () => {
    const kept = extractDomainsFromResultHrefs(measured.map((d) => `https://${d}/`), measured.length);
    expect(kept.length).toBeGreaterThan(measured.length * 0.8);
  });
});
