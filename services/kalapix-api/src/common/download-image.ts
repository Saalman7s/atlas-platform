import { createHash } from 'crypto';
import { lookup } from 'dns/promises';
import { isIP } from 'net';
import { optimizeImage } from '@atlas/images';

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
 * extensions instead of drifting from this one.
 *
 * Deliberately no `image/avif` entry: AVIF support downstream (WooCommerce
 * media library / older browsers) is inconsistent, so `fetchImage` below
 * converts any AVIF it fetches to `jpg` via `@atlas/images` before it ever reaches
 * this whitelist — AVIF is never a value callers see as a final
 * `extension`, and a raw `.avif` *upload* (the file-picker path, which has
 * no decoder in front of it) is still correctly rejected. */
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

// KPX-M13 correction: the DTOs on this intake path (`FetchUrlDto`,
// `FetchUrlImgQueryDto`, `CreateImageDto`) used to validate with `@IsUrl`,
// which rejected whitespace/zero-width/quoted/protocol-relative input with
// a generic message *before* `normalizeImageUrl` below ever ran — this is
// the length bound that replaces it, long enough for any realistic
// http(s) URL (including a Google wrapper URL carrying a second, encoded
// URL in `imgurl=`) but short of being a second body-size control: Nest's
// default Express body parser already caps a JSON request body at ~100KB,
// so this can't itself admit a multi-megabyte `data:` URI — those are
// rejected by `normalizeImageUrl` with a clear Persian message anyway
// (data: is documented as browser-only, see its check below), not
// intended to be fetched server-side.
export const MAX_IMAGE_URL_INPUT_LENGTH = 8192;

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
        Accept: 'image/avif,image/webp,image/apng,image/*,text/html;q=0.9,*/*;q=0.8',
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

// Characters that are invisible or structurally meaningless in a URL but
// make `new URL()` throw outright (zero-width marks, BOM, bidi marks) or
// get pasted around one by accident (straight/curly quotes) — operators
// paste from a chat app, a spreadsheet cell, or a "Copy link" button that
// wraps the value, and the previous helper forwarded all of that to
// `new URL()` verbatim and let it throw "Invalid URL" with no explanation.
const ZERO_WIDTH_OR_BIDI_RE = /[​-‏﻿]/g;
const WRAPPING_QUOTES_RE = /^['"“”‘’«»]+|['"“”‘’«»]+$/g;

export class InvalidImageUrlError extends Error {}

function safeParseUrl(raw: string): URL | null {
  try {
    return new URL(raw);
  } catch {
    return null;
  }
}

/** Unwraps one layer of a Google Images wrapper link:
 *  - a google.com `/imgres` link with `?imgurl=<target>&imgrefurl=...` (the
 *    "click an image in Google Images" link) — Google serves this as a
 *    bare 301 to its own search homepage with no JS, so following
 *    redirects (as the rest of this file does) cannot recover the target;
 *    it has to come from the query string before any request is made.
 *  - a google.com `/url` link with `?url=<target>` / `?q=<target>` (the
 *    older link-wrapping redirector, also seen wrapping image referrer links).
 * Returns `null` if `u` is not one of these, so the caller's loop stops. */
function unwrapGoogleWrapper(u: URL): URL | null {
  const host = u.hostname.toLowerCase();
  if (!/(^|\.)google\.[a-z.]{2,}$/.test(host)) return null;
  if (u.pathname === '/imgres') {
    const imgurl = u.searchParams.get('imgurl');
    return imgurl ? safeParseUrl(imgurl) : null;
  }
  if (u.pathname === '/url') {
    const wrapped = u.searchParams.get('url') ?? u.searchParams.get('q');
    return wrapped ? safeParseUrl(wrapped) : null;
  }
  return null;
}

/** Normalizes an operator-pasted image URL into something `fetch()` can
 * take: strips invisible/wrapping characters `new URL()` would otherwise
 * choke on, upgrades a protocol-relative `//host/x.jpg` to `https:`, and
 * unwraps Google Images wrapper links down to the real target. Throws
 * `InvalidImageUrlError` with an operator-facing Persian message for
 * `blob:`/`data:` (client-only — see `fetchImage`'s caller) and for
 * anything that still isn't a parseable URL afterwards. */
export function normalizeImageUrl(raw: string): string {
  const stripped = raw
    .normalize('NFC')
    .replace(ZERO_WIDTH_OR_BIDI_RE, '')
    .replace(/[\r\n\t]/g, ' ')
    .trim()
    .replace(WRAPPING_QUOTES_RE, '')
    .trim();

  if (!stripped) {
    throw new InvalidImageUrlError('آدرس تصویر خالی است');
  }
  if (/^blob:/i.test(stripped)) {
    throw new InvalidImageUrlError(
      'آدرس blob: فقط در مرورگر خودتان معتبر است — روی عکس راست‌کلیک کنید و «Copy image» را بزنید، یا فایل را با «انتخاب فایل» بار کنید',
    );
  }
  if (/^data:/i.test(stripped)) {
    // data: URIs are resolved entirely client-side (the frontend never
    // sends one here) — rejecting with one clear message instead of
    // letting it reach `fetchWithGuardedRedirects` below, where it would
    // otherwise fail the http(s)-only protocol check with a misleading
    // "wrong protocol" reason.
    throw new InvalidImageUrlError('آدرس data: باید در خود مرورگر پردازش شود، نه در سرور — لطفاً از «انتخاب فایل» استفاده کنید');
  }

  const candidate = stripped.startsWith('//') ? `https:${stripped}` : stripped;

  // `new URL()` already percent-encodes a raw space or non-ASCII (e.g.
  // Persian/Arabic) character in the path/query on its own — verified
  // empirically (KPX-M13) — so it only needs a second try, via `encodeURI`,
  // for the rarer input that still throws after that (e.g. a stray `%`).
  let parsed = safeParseUrl(candidate) ?? safeParseUrl(encodeURI(candidate));
  if (!parsed) {
    throw new InvalidImageUrlError('آدرس وارد شده معتبر نیست');
  }

  for (let hop = 0; hop < 3; hop++) {
    const unwrapped = unwrapGoogleWrapper(parsed);
    if (!unwrapped) break;
    parsed = unwrapped;
  }

  return parsed.toString();
}

/** Magic-byte sniffing — used only when the server's declared Content-Type
 * is missing or one of `GENERIC_CONTENT_TYPES`/unrecognized. Sniffing must
 * be by bytes, not by trusting a header (card ۳۸'s guarantee that a
 * non-image response is rejected has to hold even when the header lies).
 * Returns `null` for anything not recognized — never a guessed fallback. */
export function sniffImageExtension(buffer: Buffer): string | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (buffer.length >= 6 && buffer.subarray(0, 3).toString('ascii') === 'GIF' && /8[79]a/.test(buffer.subarray(3, 6).toString('ascii'))) return 'gif';
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp';
  if (buffer.length >= 2 && buffer[0] === 0x42 && buffer[1] === 0x4d) return 'bmp';
  if (buffer.length >= 4 && buffer[0] === 0x49 && buffer[1] === 0x49 && buffer[2] === 0x2a && buffer[3] === 0x00) return 'tiff'; // little-endian "II*\0"
  if (buffer.length >= 4 && buffer[0] === 0x4d && buffer[1] === 0x4d && buffer[2] === 0x00 && buffer[3] === 0x2a) return 'tiff'; // big-endian "MM\0*"
  if (buffer.length >= 12 && buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    const brand = buffer.subarray(8, 12).toString('ascii');
    if (brand === 'avif' || brand === 'avis') return 'avif';
  }
  return null;
}

// KPX-M13 correction: `response.text()` buffers the *entire* body before
// returning — for the HTML-page branch above that is attacker/mistake
// controlled (any URL an operator pastes) and was unbounded. `og:image` is
// always in `<head>`, so reading past a modest cap and stopping is both
// safe and sufficient; this never runs on the already-size-checked binary
// image path below.
const HTML_SNIFF_MAX_BYTES = 2 * 1024 * 1024;

/** Reads at most `maxBytes` of `response`'s body as UTF-8 text, stopping
 * (not erroring) once the cap is hit — the caller only needs enough of the
 * document to find a `<meta>` tag in `<head>`. */
async function readTextCapped(response: Response, maxBytes: number): Promise<string> {
  const body = response.body;
  if (!body) return '';
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        total += value.byteLength;
        if (total >= maxBytes) break;
      }
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

const OG_IMAGE_RES = [
  /<meta[^>]+property=["']og:image(?::url)?["'][^>]+content=["']([^"']+)["']/i,
  /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::url)?["']/i,
  /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
  /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i,
  /<link[^>]+rel=["']image_src["'][^>]+href=["']([^"']+)["']/i,
];

/** Best-effort extraction of "the image this page is about" from its HTML —
 * `og:image`/`twitter:image`/`<link rel=image_src>`, in that order, resolved
 * against the page's own (post-redirect) URL. Regex, not an HTML parser: a
 * full DOM parse is unjustified for a one-shot fallback and would add a
 * dependency; it only needs to find one `<meta>` tag. */
export function extractPageImage(html: string, baseUrl: string): string | null {
  for (const re of OG_IMAGE_RES) {
    const match = html.match(re);
    const content = match?.[1];
    if (!content) continue;
    const resolved = safeParseUrl(content) ?? safeParseUrl(new URL(content, baseUrl).toString());
    if (resolved) return resolved.toString();
  }
  return null;
}

/** Downloads a remote image URL and returns its bytes — mirrors the Python
 * approve_candidates()/confirm_and_download() fetch behavior (size cap,
 * extension inference), but unlike the Python original: enforces
 * http(s)-only + blocks private/internal addresses (including through
 * redirects) to prevent SSRF/local-file-disclosure, rejects oversized
 * content instead of silently truncating it, and validates the response's
 * real bytes instead of trusting the URL's file extension or a
 * generic/absent Content-Type header.
 *
 * `depth` is internal (one extra hop when the response is an HTML page with
 * an extractable `og:image` — see `extractPageImage`); callers always omit
 * it. */
export async function fetchImage(rawUrl: string, depth = 0): Promise<FetchImageResult> {
  let normalizedUrl: string;
  try {
    normalizedUrl = normalizeImageUrl(rawUrl);
  } catch (err) {
    const message = (err as Error).message;
    return { ok: false, reason: message, detail: `normalize: ${message} raw=${rawUrl.slice(0, 200)}` };
  }

  let response: Response;
  try {
    response = await fetchWithGuardedRedirects(normalizedUrl);
  } catch (err) {
    const e = err as Error & { cause?: { code?: string; message?: string } };
    const detail = `${e.name}: ${e.message}${e.cause ? ` (cause: ${e.cause.code ?? ''} ${e.cause.message ?? ''})` : ''}`;
    if (e.name === 'TimeoutError' || e.name === 'AbortError') {
      return { ok: false, reason: 'سایت تصویر در ۱۵ ثانیه پاسخ نداد — از «انتخاب فایل» یا کپی و Ctrl+V استفاده کنید', detail };
    }
    if (e.message.startsWith('Only http(s)')) {
      return { ok: false, reason: 'فقط آدرس‌های http یا https پشتیبانی می‌شوند — این آدرس با پروتکل دیگری شروع شده است', detail };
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
  let extension: string | undefined = contentType === 'image/avif' ? undefined : CONTENT_TYPE_TO_EXTENSION[contentType];
  const isAvifByHeader = contentType === 'image/avif';

  // The URL was a web page, not an image — try to pull the page's own
  // "social preview" image out of its HTML before giving up. One hop only
  // (`depth === 0`): if that extracted image is *also* an HTML page, two
  // sites pointing `og:image` at each other would otherwise loop forever.
  if (!extension && !isAvifByHeader && contentType.startsWith('text/html') && depth === 0) {
    const html = await readTextCapped(response, HTML_SNIFF_MAX_BYTES).catch(() => '');
    const pageImage = extractPageImage(html, response.url);
    if (pageImage) {
      const nested = await fetchImage(pageImage, depth + 1);
      if (nested.ok) return nested;
      return {
        ok: false,
        reason: 'این آدرس یک صفحه‌ی وب است؛ تصویر آن (og:image) پیدا شد اما دریافت نشد — روی خود عکس راست‌کلیک کنید و Copy image address را بزنید',
        detail: `html og:image=${pageImage} nested_detail=${nested.detail}`,
      };
    }
    return {
      ok: false,
      reason: 'این آدرس یک صفحه‌ی وب است و تصویری در آن پیدا نشد — روی خود عکس راست‌کلیک کنید و «Copy image address» را بزنید',
      detail: `content-type=${contentType} url=${response.url}`,
    };
  }
  if (!extension && !isAvifByHeader && contentType.startsWith('text/html')) {
    return {
      ok: false,
      reason: 'این آدرس یک صفحه‌ی وب است، نه خود عکس — روی عکس راست‌کلیک کنید و «Copy image address» را بزنید',
      detail: `content-type=${contentType} url=${response.url}`,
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

  // Content-Type was missing/generic/unrecognized (not HTML — handled
  // above) — e.g. `application/octet-stream`, `text/plain`, or nothing at
  // all, which plenty of ordinary web servers send for a perfectly real
  // image. Sniff the real bytes instead of rejecting on a useless header.
  if (!extension && !isAvifByHeader) {
    const sniffed = sniffImageExtension(buffer);
    if (!sniffed) {
      return {
        ok: false,
        reason: `فایل این آدرس تصویر نیست (نوع اعلام‌شده: ${contentType || 'نامشخص'})`,
        detail: `content-type=${contentType} sniff=none bytes=${buffer.length}`,
      };
    }
    extension = sniffed;
  }

  // AVIF (by header or sniff) and TIFF (by sniff/header) are never returned
  // as-is — neither renders reliably in WooCommerce's media library or in
  // browsers, so both are decoded and re-encoded to JPEG via
  // `@atlas/images`' existing sharp-based `optimizeImage` (already a
  // declared dependency here) rather than adding a second, direct `sharp`
  // import. KPX-M13 correction: TIFF was previously accepted into
  // `ALLOWED_IMAGE_EXTENSIONS` unconverted on this path (card ۳۸) with no
  // check that anything downstream could actually display it — the
  // multipart file-upload path still accepts a raw `.tiff` unconverted,
  // which is a separate, pre-existing gap this card does not fix.
  if (isAvifByHeader || extension === 'avif' || extension === 'tiff') {
    try {
      const { buffer: jpegBuffer } = await optimizeImage(buffer);
      const sha256Hash = createHash('sha256').update(jpegBuffer).digest('hex');
      return { ok: true, image: { buffer: jpegBuffer, extension: 'jpg', sha256Hash } };
    } catch (err) {
      return {
        ok: false,
        reason: 'تصویر قابل تبدیل نبود — فایل را با فرمت jpg یا png دوباره امتحان کنید',
        detail: (err as Error).message,
      };
    }
  }

  const sha256Hash = createHash('sha256').update(buffer).digest('hex');
  return { ok: true, image: { buffer, extension: extension!, sha256Hash } };
}

/** Same as `fetchImage` but returns null on any failure, for callers that
 * skip a slot rather than explain the failure. */
export async function downloadImage(url: string): Promise<DownloadedImage | null> {
  const result = await fetchImage(url);
  return result.ok ? result.image : null;
}
