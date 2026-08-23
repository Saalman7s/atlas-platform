import { isLatin1Encodable, sanitizeFilename, WordPressClient } from './wp-client';

describe('isLatin1Encodable', () => {
  it('accepts plain ASCII', () => {
    expect(isLatin1Encodable('placeholder.png')).toBe(true);
  });

  it('rejects Persian text (outside 0x00-0xFF)', () => {
    expect(isLatin1Encodable('کفش مردانه چرم')).toBe(false);
  });

  it('accepts Western-European accented text (within latin-1 range)', () => {
    expect(isLatin1Encodable('café')).toBe(true);
  });
});

describe('sanitizeFilename', () => {
  it('keeps ASCII filenames untouched', () => {
    expect(sanitizeFilename('6260123456789.jpg')).toBe('6260123456789.jpg');
  });

  it('falls back to an ASCII stem when the filename has non-latin-1 chars', () => {
    expect(sanitizeFilename('کفش-مردانه.jpg')).toMatch(/^product_\d+\.jpg$/);
  });

  it('leaves latin-1-safe filenames untouched, including their extension case', () => {
    expect(sanitizeFilename('barcode-6260123.JPG')).toBe('barcode-6260123.JPG');
  });
});

describe('WordPressClient.uploadMedia — X-WP-Title header with a real Persian title', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('omits X-WP-Title for a Persian title instead of throwing (matches wp_api.py behavior)', async () => {
    let capturedHeaders: Record<string, string> = {};
    global.fetch = jest.fn(async (_url, init) => {
      capturedHeaders = (init?.headers as Record<string, string>) ?? {};
      return new Response(
        JSON.stringify({ id: 42, source_url: 'https://example.com/media/42.jpg' }),
        { status: 201 },
      );
    }) as unknown as typeof fetch;

    const client = new WordPressClient({
      wpUrl: 'https://example.com',
      wpUser: 'admin',
      wpAppPassword: 'xxxx xxxx xxxx xxxx xxxx xxxx',
    });

    const result = await client.uploadMedia(
      Buffer.from('fake-image-bytes'),
      '6260123456789.jpg',
      'کفش مردانه چرم اصل - سایز ۴۲',
    );

    expect(result.id).toBe(42);
    expect(capturedHeaders['X-WP-Title']).toBeUndefined();
    expect(capturedHeaders['Content-Disposition']).toBe(
      'attachment; filename="6260123456789.jpg"',
    );
  });

  it('sets X-WP-Title for a latin-1-safe title', async () => {
    let capturedHeaders: Record<string, string> = {};
    global.fetch = jest.fn(async (_url, init) => {
      capturedHeaders = (init?.headers as Record<string, string>) ?? {};
      return new Response(
        JSON.stringify({ id: 7, source_url: 'https://example.com/media/7.jpg' }),
        { status: 201 },
      );
    }) as unknown as typeof fetch;

    const client = new WordPressClient({
      wpUrl: 'https://example.com',
      wpUser: 'admin',
      wpAppPassword: 'xxxx xxxx xxxx xxxx xxxx xxxx',
    });

    await client.uploadMedia(Buffer.from('fake-image-bytes'), 'shoe.jpg', 'Leather Shoe');

    expect(capturedHeaders['X-WP-Title']).toBe('Leather Shoe');
  });
});
