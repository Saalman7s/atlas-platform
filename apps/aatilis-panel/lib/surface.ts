// Host-based surfaces for middleware.ts — see
// docs/aatilis-panel/tasks/consolidation/PACK.md#shared-contract.
//
// EDGE-SAFE: this file is imported by middleware (edge runtime). No node
// imports, no next/*, no prisma, nothing that touches a cookie. Keep it that way.
//
// Two surfaces share one app:
//   public  marketing host(s) in PUBLIC_HOSTS (uzify.ir). NO auth surface: the only
//           things that answer are the landing page, its static assets, health,
//           robots/sitemap. Everything else is 404 (deny-by-default).
//   panel   every other host (panel.uzify.ir, localhost, an IP, ...). An unknown
//           host is a panel host on purpose, so today's access paths keep working;
//           the cost is that it must never be *more* open than the panel.
//
// The host is read from the `Host` header only. `X-Forwarded-Host` is never
// consulted (it is attacker-controlled and would let a caller pick a surface).

export type Surface = 'public' | 'panel';

// Env contract (runtime, server-side, deliberately NOT NEXT_PUBLIC_*). A blank or
// unparsable value falls back to the default instead of throwing in middleware.
export const DEFAULT_PUBLIC_HOSTS = ['uzify.ir', 'www.uzify.ir'] as const;
export const DEFAULT_PANEL_ORIGIN = 'https://panel.uzify.ir';

/** `Host` header -> bare lowercase hostname (port and trailing dot stripped). */
export function normalizeHost(raw: string | null | undefined): string {
  let host = (raw ?? '').trim().toLowerCase();
  if (!host) return '';
  if (host.startsWith('[')) {
    // IPv6 literal: "[::1]:3005" -> "[::1]"
    const end = host.indexOf(']');
    host = end === -1 ? host : host.slice(0, end + 1);
  } else {
    const colon = host.indexOf(':');
    if (colon !== -1) host = host.slice(0, colon);
  }
  return host.replace(/\.$/, '');
}

let hostsCacheKey: string | undefined;
let hostsCacheValue: ReadonlySet<string> = new Set(DEFAULT_PUBLIC_HOSTS);

/** The set of public (marketing) hostnames, from PUBLIC_HOSTS (comma separated). */
export function getPublicHosts(): ReadonlySet<string> {
  const raw = process.env.PUBLIC_HOSTS?.trim() ?? '';
  if (raw === hostsCacheKey) return hostsCacheValue;
  const parsed = raw
    .split(',')
    .map((h) => normalizeHost(h))
    .filter(Boolean);
  hostsCacheKey = raw;
  hostsCacheValue = new Set(parsed.length > 0 ? parsed : DEFAULT_PUBLIC_HOSTS);
  return hostsCacheValue;
}

/** Which surface a request to `host` (the raw `Host` header) belongs to. */
export function getSurface(host: string | null | undefined): Surface {
  const name = normalizeHost(host);
  return name !== '' && getPublicHosts().has(name) ? 'public' : 'panel';
}

/** Origin of the panel (PANEL_ORIGIN), no trailing slash. Used for public -> panel redirects. */
export function getPanelOrigin(): string {
  const raw = process.env.PANEL_ORIGIN?.trim();
  if (!raw) return DEFAULT_PANEL_ORIGIN;
  try {
    const url = new URL(raw);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return DEFAULT_PANEL_ORIGIN;
    return url.origin;
  } catch {
    return DEFAULT_PANEL_ORIGIN;
  }
}

export interface AllowList {
  /** Matches the path exactly (a trailing slash is ignored). */
  readonly exact: readonly string[];
  /** Matches the path itself or anything below it, on a segment boundary ("/api/auth" matches "/api/auth/x", not "/api/authx"). */
  readonly prefixes: readonly string[];
}

// Public surface: what the marketing host may serve. `/` and `/landing` are handled
// by the middleware itself (rewrite / redirect) and are deliberately not listed.
// Static dirs are the ones the landing actually uses; `public/uploads` (user
// avatars/banners) and `public/vs` (Monaco editor) are panel-only.
export const PUBLIC_ALLOW: AllowList = {
  exact: ['/robots.txt', '/sitemap.xml', '/api/health', '/favicon.ico'],
  prefixes: ['/_next', '/fonts', '/media'],
};

// Panel surface: what needs NO NextAuth session at the middleware. Everything not
// listed here needs a session token (pages -> /signin, /api -> 401).
// Each entry was measured against the route handlers (78 routes), not guessed.
export const PANEL_ANON_ALLOW: AllowList = {
  exact: [
    // pages
    '/signin',
    '/signup',
    '/verify-email',
    '/reset-password',
    '/change-password',
    // API
    '/api/health',
    '/api/init',
    '/api/payment/zibal/verify',
    // crawlers: app/robots.ts + app/sitemap.ts answer Disallow-all on the panel host
    '/robots.txt',
    '/sitemap.xml',
    '/favicon.ico',
  ],
  prefixes: [
    '/api/auth', // NextAuth + signup/register/verify/reset (each does its own check)
    '/api/webhooks', // WooCommerce etc. — authenticated by their own shared secret
    '/api/db-manager', // phpMyAdmin proxy with its own session — REVIEW (kept as-is)
    '/_next',
    '/fonts',
    '/media',
    '/uploads',
    '/vs',
  ],
};

/** Pages a signed-in user is bounced away from (to `/`). */
export const PANEL_GUEST_ONLY_PAGES: readonly string[] = ['/signin', '/signup'];

/** Pages and APIs only an ADMIN token may use (checked after the session check). */
export const PANEL_ADMIN_PREFIXES: readonly string[] = ['/user-management', '/dashboard/monitoring'];

function stripTrailingSlash(pathname: string): string {
  return pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
}

export function matchesPrefix(pathname: string, prefix: string): boolean {
  const path = stripTrailingSlash(pathname);
  return path === prefix || path.startsWith(`${prefix}/`);
}

export function isAllowed(list: AllowList, pathname: string): boolean {
  const path = stripTrailingSlash(pathname);
  return list.exact.includes(path) || list.prefixes.some((p) => matchesPrefix(path, p));
}

/**
 * Paths we refuse to reason about. An allowlist is only as good as the path it is
 * compared with, so anything that a later layer might normalise into a different
 * route (dot segments, doubled or encoded slashes, backslashes, NUL/control chars)
 * is denied outright instead of being matched.
 */
export function isSuspiciousPath(pathname: string): boolean {
  if (!pathname.startsWith('/')) return true;
  if (pathname.includes('//') || pathname.includes('\\')) return true;
  if (/(^|\/)\.\.?(\/|$)/.test(pathname)) return true;
  if (/%(2f|5c|2e|00)/i.test(pathname)) return true;
  // eslint-disable-next-line no-control-regex
  return /[\u0000-\u001f\u007f]/.test(pathname);
}
