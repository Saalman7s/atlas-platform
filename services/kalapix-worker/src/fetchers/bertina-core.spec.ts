import { parseBertinaWebUrls, parseBertinaImages, isBlacklistedImageSrc } from './bertina-core';

function nextPushBlock(content: string): string {
  return `self.__next_f.push([1,${JSON.stringify(content)}])`;
}

describe('isBlacklistedImageSrc', () => {
  it('flags known ad/logo/tracking patterns', () => {
    expect(isBlacklistedImageSrc('https://x.com/logo.png')).toBe(true);
    expect(isBlacklistedImageSrc('https://x.com/tracking-pixel.gif')).toBe(true);
    expect(isBlacklistedImageSrc('https://x.com/product.jpg')).toBe(false);
  });
});

describe('parseBertinaWebUrls', () => {
  it('extracts external (non-bertina) urls from next_f push blocks', () => {
    const html = nextPushBlock('"url":"https://digikala.com/product/x" "url":"https://bertina.ir/internal"');
    const urls = parseBertinaWebUrls(html, 10);
    expect(urls).toEqual(['https://digikala.com/product/x']);
  });
});

describe('parseBertinaImages', () => {
  it('returns [] when auth-required marker is present', () => {
    const html = 'احراز هویت برای جستجوی تصویر لازم است';
    expect(parseBertinaImages(html, 10)).toEqual([]);
  });

  it('extracts image/url/title triples', () => {
    const html = nextPushBlock(
      '"image":"https://x.com/a.jpg" "url":"https://x.com/p/a" "title":"Product A"',
    );
    const results = parseBertinaImages(html, 10);
    expect(results).toEqual([{ image: 'https://x.com/a.jpg', url: 'https://x.com/p/a', title: 'Product A' }]);
  });
});
