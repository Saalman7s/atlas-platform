import { normalizeImageUrl, InvalidImageUrlError, sniffImageExtension, extractPageImage } from './download-image';

describe('normalizeImageUrl', () => {
  it('trims surrounding whitespace, newlines and tabs', () => {
    expect(normalizeImageUrl('  https://example.com/x.jpg  ')).toBe('https://example.com/x.jpg');
    expect(normalizeImageUrl('https://example.com/x.jpg\n')).toBe('https://example.com/x.jpg');
  });

  it('strips zero-width characters and a BOM', () => {
    expect(normalizeImageUrl('​https://example.com/x.jpg﻿')).toBe('https://example.com/x.jpg');
  });

  it('strips wrapping straight and curly quotes', () => {
    expect(normalizeImageUrl('"https://example.com/x.jpg"')).toBe('https://example.com/x.jpg');
    expect(normalizeImageUrl('“https://example.com/x.jpg”')).toBe('https://example.com/x.jpg');
  });

  it('percent-encodes unencoded Persian/Arabic characters in the path', () => {
    expect(normalizeImageUrl('https://example.com/فایل.jpg')).toBe('https://example.com/%D9%81%D8%A7%DB%8C%D9%84.jpg');
  });

  it('upgrades a protocol-relative URL to https:', () => {
    expect(normalizeImageUrl('//example.com/x.jpg')).toBe('https://example.com/x.jpg');
  });

  it('accepts plain http:// (not only https://)', () => {
    expect(normalizeImageUrl('http://example.com/x.jpg')).toBe('http://example.com/x.jpg');
  });

  it('unwraps a Google Images /imgres?imgurl= link', () => {
    const wrapped = 'https://www.google.com/imgres?imgurl=https%3A%2F%2Fexample.com%2Fcat.jpg&imgrefurl=https%3A%2F%2Fexample.com%2Fpage';
    expect(normalizeImageUrl(wrapped)).toBe('https://example.com/cat.jpg');
  });

  it('unwraps a Google /url?url= redirector link', () => {
    const wrapped = 'https://www.google.com/url?url=https%3A%2F%2Fexample.com%2Fcat.jpg&usg=abc';
    expect(normalizeImageUrl(wrapped)).toBe('https://example.com/cat.jpg');
  });

  it('rejects blob: with a dedicated Persian message', () => {
    expect(() => normalizeImageUrl('blob:https://example.com/123-abc')).toThrow(InvalidImageUrlError);
    try {
      normalizeImageUrl('blob:https://example.com/123-abc');
    } catch (err) {
      expect((err as Error).message).toContain('blob:');
    }
  });

  it('rejects an empty/garbage string with a Persian message, not a raw "Invalid URL"', () => {
    expect(() => normalizeImageUrl('   ')).toThrow(InvalidImageUrlError);
    expect(() => normalizeImageUrl('not a url at all')).toThrow(InvalidImageUrlError);
  });

  it('leaves an ordinary URL with a query string untouched', () => {
    expect(normalizeImageUrl('https://cdn.example.com/x.jpg?w=600&format=webp')).toBe('https://cdn.example.com/x.jpg?w=600&format=webp');
  });
});

describe('sniffImageExtension', () => {
  it('recognizes jpeg, png, gif, webp, bmp and avif magic bytes', () => {
    expect(sniffImageExtension(Buffer.from([0xff, 0xd8, 0xff, 0xe0]))).toBe('jpg');
    expect(sniffImageExtension(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0]))).toBe('png');
    expect(sniffImageExtension(Buffer.from('GIF89a', 'ascii'))).toBe('gif');
    expect(sniffImageExtension(Buffer.concat([Buffer.from('RIFF', 'ascii'), Buffer.from([0, 0, 0, 0]), Buffer.from('WEBP', 'ascii')]))).toBe('webp');
    expect(sniffImageExtension(Buffer.from([0x42, 0x4d, 0, 0]))).toBe('bmp');
    expect(
      sniffImageExtension(Buffer.concat([Buffer.from([0, 0, 0, 0x1c]), Buffer.from('ftyp', 'ascii'), Buffer.from('avif', 'ascii')])),
    ).toBe('avif');
  });

  it('returns null for a non-image buffer (e.g. an HTML error page)', () => {
    expect(sniffImageExtension(Buffer.from('<html><body>not an image</body></html>'))).toBeNull();
  });
});

describe('extractPageImage', () => {
  it('extracts og:image and resolves it against the page URL', () => {
    const html = '<html><head><meta property="og:image" content="https://example.com/social.jpg"/></head></html>';
    expect(extractPageImage(html, 'https://example.com/product/1')).toBe('https://example.com/social.jpg');
  });

  it('resolves a relative og:image against the page URL', () => {
    const html = '<html><head><meta property="og:image" content="/images/social.jpg"/></head></html>';
    expect(extractPageImage(html, 'https://example.com/product/1')).toBe('https://example.com/images/social.jpg');
  });

  it('falls back to twitter:image when og:image is absent', () => {
    const html = '<html><head><meta name="twitter:image" content="https://example.com/tw.jpg"></head></html>';
    expect(extractPageImage(html, 'https://example.com/product/1')).toBe('https://example.com/tw.jpg');
  });

  it('returns null when the page has no image meta tags', () => {
    expect(extractPageImage('<html><head><title>no image here</title></head></html>', 'https://example.com')).toBeNull();
  });
});
