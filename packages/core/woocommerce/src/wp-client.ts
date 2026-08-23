import { basicAuthHeader, withTimeoutRetry } from './http';

/** Port of kalapix/wp_api.py's WordPressClient. */
export type WordPressSiteCredentials = {
  wpUrl: string;
  wpUser: string;
  wpAppPassword: string;
};

export type UploadedMedia = {
  id: number;
  url: string;
  sourceUrl: string;
  title: string;
};

const MIME_MAP: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
};

/**
 * latin-1 (ISO-8859-1) covers exactly code points 0x00–0xFF. This is the
 * same check Python's `str.encode("latin-1")` performs, and it's also the
 * boundary the Fetch spec enforces on header values (ByteString) — so this
 * function tells us up front whether `fetch()` would throw when the string
 * is used as a header value, instead of letting undici throw a raw
 * "not a valid header value" TypeError deep in the retry loop.
 */
function isLatin1Encodable(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 0xff) return false;
  }
  return true;
}

function isAsciiEncodable(value: string): boolean {
  for (let i = 0; i < value.length; i++) {
    if (value.charCodeAt(i) > 0x7f) return false;
  }
  return true;
}

function guessMimeType(filename: string): string {
  const ext = filename.slice(filename.lastIndexOf('.')).toLowerCase();
  return MIME_MAP[ext] ?? 'application/octet-stream';
}

/**
 * HTTP header values are restricted to latin-1. When the given filename
 * isn't latin-1-safe, fall back to its (ASCII-safe) stem, and finally to a
 * timestamp-based name — mirrors wp_api.py's upload_media() exactly.
 */
function sanitizeFilename(filename: string): string {
  if (isLatin1Encodable(filename)) return filename;

  const dot = filename.lastIndexOf('.');
  const stem = dot > 0 ? filename.slice(0, dot) : filename;
  const ext = dot > 0 ? filename.slice(dot).toLowerCase() : '';

  const safeName = isAsciiEncodable(stem) ? stem : `product_${Math.floor(Date.now() / 1000)}`;
  return safeName + ext;
}

export class WordPressClient {
  private readonly apiUrl: string;
  private readonly baseHeaders: Record<string, string>;
  private readonly timeoutMs = 60_000;

  constructor(site: WordPressSiteCredentials) {
    const baseUrl = site.wpUrl.replace(/\/+$/, '');
    this.apiUrl = `${baseUrl}/wp-json/wp/v2`;
    this.baseHeaders = {
      Authorization: basicAuthHeader(site.wpUser, site.wpAppPassword),
      'User-Agent': 'KalaPix/2.0',
    };
  }

  async testConnection(): Promise<{ ok: boolean; msg: string }> {
    try {
      const res = await fetch(`${this.apiUrl}/users/me`, {
        headers: this.baseHeaders,
        signal: AbortSignal.timeout(15_000),
      });
      if (res.status === 200) {
        const data = (await res.json()) as { name?: string };
        return { ok: true, msg: `متصل به حساب: ${data.name ?? '?'}` };
      }
      if (res.status === 401) {
        return { ok: false, msg: 'احراز هویت ناموفق — Application Password را بررسی کنید' };
      }
      const text = await res.text().catch(() => '');
      return { ok: false, msg: `خطا ${res.status}: ${text.slice(0, 100)}` };
    } catch (e) {
      return { ok: false, msg: e instanceof Error ? e.message : String(e) };
    }
  }

  /**
   * Uploads an image buffer to the WordPress media library.
   *
   * `title` becomes the `X-WP-Title` header — a header value that must be
   * latin-1 safe. Non-latin-1 titles (e.g. Persian product names) are
   * silently dropped from the header, exactly as wp_api.py does, rather
   * than corrupting the request or throwing.
   */
  async uploadMedia(buffer: Buffer, filename: string, title?: string): Promise<UploadedMedia> {
    const safeFilename = sanitizeFilename(filename);
    const mimeType = guessMimeType(safeFilename);

    const headers: Record<string, string> = {
      ...this.baseHeaders,
      'Content-Disposition': `attachment; filename="${safeFilename}"`,
      'Content-Type': mimeType,
    };
    if (title && isLatin1Encodable(title)) {
      headers['X-WP-Title'] = title;
    }

    return withTimeoutRetry(
      async (signal) => {
        const res = await fetch(`${this.apiUrl}/media`, {
          method: 'POST',
          headers,
          body: new Uint8Array(buffer),
          signal,
        });

        if (res.status === 200 || res.status === 201) {
          const data = (await res.json()) as {
            id: number;
            source_url?: string;
            title?: { rendered?: string };
          };
          return {
            id: data.id,
            url: data.source_url ?? '',
            sourceUrl: data.source_url ?? '',
            title: data.title?.rendered ?? '',
          };
        }
        if (res.status === 401) {
          throw new Error('احراز هویت ناموفق — Application Password درست نیست');
        }
        const text = await res.text().catch(() => '');
        throw new Error(`آپلود ناموفق ${res.status}: ${text.slice(0, 200)}`);
      },
      { timeoutMs: this.timeoutMs, retryOnConnectionError: true },
    );
  }

  async deleteMedia(mediaId: number, force = true): Promise<boolean> {
    try {
      const res = await fetch(
        `${this.apiUrl}/media/${mediaId}?force=${force ? 1 : 0}`,
        { method: 'DELETE', headers: this.baseHeaders, signal: AbortSignal.timeout(15_000) },
      );
      return res.status === 200 || res.status === 410;
    } catch {
      return false;
    }
  }

  async getMedia(mediaId: number): Promise<Record<string, unknown> | null> {
    try {
      const res = await fetch(`${this.apiUrl}/media/${mediaId}`, {
        headers: this.baseHeaders,
        signal: AbortSignal.timeout(15_000),
      });
      if (res.status === 200) return (await res.json()) as Record<string, unknown>;
      return null;
    } catch {
      return null;
    }
  }
}

export { isLatin1Encodable, sanitizeFilename };
