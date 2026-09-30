import { createHash } from 'crypto';
import { lookup } from 'dns/promises';
import { isIP } from 'net';

export interface DownloadedImage {
  buffer: Buffer;
  extension: string;
  sha256Hash: string;
}

// 12 MB, not 8 — this is the cap production has shipped with on the upload
// path (`images.controller.ts`'s `create()` multer limit defaults to
// `12 * 1024 * 1024`), and it is what card 36 required this shared helper
// not to regress from. Raising the URL-fetch cap to match keeps both
// intake paths on the same number instead of silently disagreeing.
const MAX_IMAGE_BYTES = 12 * 1024 * 1024;

/** Single source of truth for "what is an image" on both intake paths —
 * the URL fetch below keys off the response's real `Content-Type`, and
 * `images.service.ts` imports `ALLOWED_IMAGE_EXTENSIONS` so the multipart
 * upload path (`extensionFromFilename`) accepts exactly the same set of
 * extensions instead of drifting from this one. */
const CONTENT_TYPE_TO_EXTENSION: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'image/bmp': 'bmp',
  'image/x-ms-bmp': 'bmp',
  'image/tiff': 'tiff',
};
export const ALLOWED_IMAGE_EXTENSIONS = new Set(Object.values(CONTENT_TYPE_TO_EXTENSION));
const MAX_REDIRECTS = 3;
const FETCH_TIMEOUT_MS = 15_000;

/** IPv4/IPv6 loopback, private, link-local (incl. cloud metadata 169.254.169.254),
 * and other non-public ranges — blocks SSRF to internal services. */
function isPrivateOrReservedIp(ip: string): boolean {
  const version = isIP(ip);
  if (version === 4) {
    const [a, b] = ip.split('.').map(Number);
    if (a === undefined || b === undefined) return true;
    if (a === 127 || a === 10 || a === 0 || a >= 224) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 169 && b === 254) return true;
    return false;
  }
  if (version === 6) {
    const lower = ip.toLowerCase();
    if (lower === '::1' || lower === '::') return true;
    if (lower.startsWith('fe80:')) return true; // link-local
    if (lower.startsWith('fc') || lower.startsWith('fd')) return true; // unique-local
    if (lower.startsWith('::ffff:')) {
      const mapped = lower.slice('::ffff:'.length);
      if (isIP(mapped) === 4) return isPrivateOrReservedIp(mapped);
    }
    return false;
  }
  return true; // unparsable — treat as unsafe
}

async function assertPublicHost(hostname: string): Promise<void> {
  const addresses = await lookup(hostname, { all: true });
  if (addresses.length === 0) throw new Error('DNS resolution failed');
  for (const { address } of addresses) {
    if (isPrivateOrReservedIp(address)) {
      throw new Error('Refusing to fetch a private/internal address');
    }
  }
}

/** Follows redirects manually, re-validating scheme + resolved host at every
 * hop — a redirect to an internal address (DNS-rebinding-adjacent SSRF)
 * would otherwise bypass a same-request-only host check. */
async function fetchWithGuardedRedirects(startUrl: string): Promise<Response> {
  let currentUrl = startUrl;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const parsed = new URL(currentUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new Error('Only http(s) URLs are allowed');
    }
    await assertPublicHost(parsed.hostname);

    const response = await fetch(currentUrl, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; KalaPix/3)' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      redirect: 'manual',
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) throw new Error('Redirect with no Location header');
      currentUrl = new URL(location, currentUrl).toString();
      continue;
    }

    return response;
  }
  throw new Error('Too many redirects');
}

/** Downloads a remote image URL and returns its bytes — mirrors the Python
 * approve_candidates()/confirm_and_download() fetch behavior (size cap,
 * extension inference), but unlike the Python original: enforces
 * http(s)-only + blocks private/internal addresses (including through
 * redirects) to prevent SSRF/local-file-disclosure, rejects oversized
 * content instead of silently truncating it, and validates the response's
 * real `Content-Type` header instead of trusting the URL's file extension.
 *
 * A URL whose extension is missing, wrong, or absent entirely (e.g. an API
 * endpoint that serves an image with no `.jpg` in the path) used to be
 * silently *coerced* to `jpg` and stored as one regardless of what bytes
 * actually came back — so an HTML error page or an SVG was fetched and
 * saved as a `.jpg` row. Now the extension is derived solely from
 * `Content-Type`; a response whose declared type is not a recognized
 * image type is rejected outright rather than renamed.
 *
 * Returns null on any failure (including an unrecognized/missing
 * Content-Type) so callers can skip that slot rather than throwing. */
export async function downloadImage(url: string): Promise<DownloadedImage | null> {
  try {
    const response = await fetchWithGuardedRedirects(url);
    if (!response.ok) return null;

    const contentType = (response.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
    const extension = CONTENT_TYPE_TO_EXTENSION[contentType];
    if (!extension) return null;

    const contentLength = response.headers.get('content-length');
    if (contentLength && Number(contentLength) > MAX_IMAGE_BYTES) return null;

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_IMAGE_BYTES) return null;
    const buffer = Buffer.from(arrayBuffer);

    const sha256Hash = createHash('sha256').update(buffer).digest('hex');
    return { buffer, extension, sha256Hash };
  } catch {
    return null;
  }
}
