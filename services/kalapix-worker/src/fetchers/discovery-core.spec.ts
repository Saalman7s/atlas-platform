import { extractDomainsFromResultHrefs, isProbableStorefrontHost, looksLikeGoogleCaptcha, resolveResultHostname } from './discovery-core';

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
