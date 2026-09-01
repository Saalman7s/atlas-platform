import { createHash } from 'crypto';
import { lookup } from 'dns/promises';
import { isIP } from 'net';

export interface DownloadedImage {
  buffer: Buffer;
  extension: string;
  sha256Hash: string;
}

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const ALLOWED_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);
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
 * approve_candidates()/confirm_and_download() fetch behavior (8MB cap,
 * jpg fallback extension), but unlike the Python original: enforces
 * http(s)-only + blocks private/internal addresses (including through
 * redirects) to prevent SSRF/local-file-disclosure, and rejects oversized
 * content instead of silently truncating it. Returns null on any failure
 * so callers can skip that slot rather than throwing. */
export async function downloadImage(url: string): Promise<DownloadedImage | null> {
  try {
    const response = await fetchWithGuardedRedirects(url);
    if (!response.ok) return null;

    const contentLength = response.headers.get('content-length');
    if (contentLength && Number(contentLength) > MAX_IMAGE_BYTES) return null;

    const arrayBuffer = await response.arrayBuffer();
    if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_IMAGE_BYTES) return null;
    const buffer = Buffer.from(arrayBuffer);

    let extension = (url.split('?')[0]?.split('.').pop() ?? 'jpg').toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(extension)) extension = 'jpg';

    const sha256Hash = createHash('sha256').update(buffer).digest('hex');
    return { buffer, extension, sha256Hash };
  } catch {
    return null;
  }
}
