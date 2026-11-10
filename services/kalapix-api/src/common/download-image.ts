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
      // Browser-like headers: many image CDNs answer 403 to bot UAs.
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36',
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      },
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

/** Why a URL fetch failed — `reason` is shown to the operator (Persian),
 * `detail` goes to the container log (KPX-M11: the old helper swallowed
 * every error, so a failed «پیش‌نمایش» left nothing in the log). */
export type FetchImageResult =
  | { ok: true; image: DownloadedImage }
  | { ok: false; reason: string; detail: string };

/** Iran's national filter answers DNS for blocked hosts with 10.10.34.x. */
function isIranFilterAddress(message: string): boolean {
  return /10\.10\.34\./.test(message);
}

/** Downloads a remote image URL and returns its bytes — mirrors the Python
 * approve_candidates()/confirm_and_download() fetch behavior (size cap,
 * extension inference), but unlike the Python original: enforces
 * http(s)-only + blocks private/internal addresses (including through
 * redirects) to prevent SSRF/local-file-disclosure, rejects oversized
 * content instead of silently truncating it, and validates the response's
 * real `Content-Type` header instead of trusting the URL's file extension.
 * The extension is derived solely from `Content-Type`; a response whose
 * declared type is not a recognized image type is rejected, not renamed. */
export async function fetchImage(url: string): Promise<FetchImageResult> {
  let response: Response;
  try {
    response = await fetchWithGuardedRedirects(url);
  } catch (err) {
    const e = err as Error & { cause?: { code?: string; message?: string } };
    const detail = `${e.name}: ${e.message}${e.cause ? ` (cause: ${e.cause.code ?? ''} ${e.cause.message ?? ''})` : ''}`;
    if (e.name === 'TimeoutError' || e.name === 'AbortError') {
      return { ok: false, reason: 'سایت تصویر در ۱۵ ثانیه پاسخ نداد — از «انتخاب فایل» یا کپی و Ctrl+V استفاده کنید', detail };
    }
    if (e.message.startsWith('Only http(s)')) {
      return { ok: false, reason: 'آدرس باید با https:// شروع شود', detail };
    }
    if (e.message.startsWith('Refusing') || isIranFilterAddress(detail)) {
      return { ok: false, reason: 'این سایت از سرور کالاپیکس در دسترس نیست (احتمالاً فیلتر) — عکس را کپی کنید و Ctrl+V بزنید', detail };
    }
    return { ok: false, reason: 'اتصال به سایت تصویر ممکن نشد — عکس را کپی کنید و Ctrl+V بزنید، یا فایل را انتخاب کنید', detail };
  }
  if (!response.ok) {
    return { ok: false, reason: `سایت تصویر خطای ${response.status} داد — عکس را کپی کنید و Ctrl+V بزنید`, detail: `HTTP ${response.status} ${response.url}` };
  }

  const contentType = (response.headers.get('content-type') ?? '').split(';')[0]!.trim().toLowerCase();
  const extension = CONTENT_TYPE_TO_EXTENSION[contentType];
  if (!extension) {
    return {
      ok: false,
      reason: contentType.startsWith('text/html')
        ? 'این آدرس صفحه‌ی وب است، نه خود عکس — روی عکس راست‌کلیک کنید و «Copy image address» را بزنید'
        : `نوع فایل (${contentType || 'نامشخص'}) عکس پشتیبانی‌شده نیست`,
      detail: `content-type=${contentType}`,
    };
  }

  const contentLength = response.headers.get('content-length');
  if (contentLength && Number(contentLength) > MAX_IMAGE_BYTES) {
    return { ok: false, reason: 'حجم عکس بیش از ۱۲ مگابایت است', detail: `content-length=${contentLength}` };
  }

  let arrayBuffer: ArrayBuffer;
  try {
    arrayBuffer = await response.arrayBuffer();
  } catch (err) {
    return { ok: false, reason: 'دریافت عکس نیمه‌کاره ماند — دوباره بزنید', detail: (err as Error).message };
  }
  if (arrayBuffer.byteLength === 0 || arrayBuffer.byteLength > MAX_IMAGE_BYTES) {
    return { ok: false, reason: 'عکس خالی یا بیش از ۱۲ مگابایت است', detail: `bytes=${arrayBuffer.byteLength}` };
  }
  const buffer = Buffer.from(arrayBuffer);
  const sha256Hash = createHash('sha256').update(buffer).digest('hex');
  return { ok: true, image: { buffer, extension, sha256Hash } };
}

/** Same as `fetchImage` but returns null on any failure, for callers that
 * skip a slot rather than explain the failure. */
export async function downloadImage(url: string): Promise<DownloadedImage | null> {
  const result = await fetchImage(url);
  return result.ok ? result.image : null;
}
