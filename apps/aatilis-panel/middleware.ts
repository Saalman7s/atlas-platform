import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getToken } from 'next-auth/jwt';
import {
  PANEL_ADMIN_PREFIXES,
  PANEL_ANON_ALLOW,
  PANEL_GUEST_ONLY_PAGES,
  PUBLIC_ALLOW,
  getPanelOrigin,
  getSurface,
  isAllowed,
  isSuspiciousPath,
  matchesPrefix,
} from '@/lib/surface';

// Deny-by-default, host-based surfaces — see lib/surface.ts and
// docs/aatilis-panel/tasks/consolidation/PACK.md#shared-contract.
//
//   public host (PUBLIC_HOSTS)  no auth surface at all; only the landing + assets + health.
//                               This middleware never reads or sets a cookie there.
//   every other host            the panel: anonymous allowlist, everything else needs a session.
//
// Every response this middleware itself produces (deny, redirect) carries
// `x-surface-deny: <reason>` and `Cache-Control: no-store, must-revalidate`. The edge
// in front of these hosts (ArvanCloud) caches for a year; if a host were ever
// mis-routed (e.g. the proxy stops forwarding `Host`), a cacheable redirect to /signin
// would be served from the marketing front for a year. `no-store` keeps that
// recoverable in minutes. Responses that pass through to a route/page are untouched.
//
// The session cookie is NextAuth's default host-scoped cookie. Do NOT set a cookie
// `domain` anywhere: widening it to `.uzify.ir` would let the marketing host read it.

const NO_STORE = 'no-store, must-revalidate';

function deny(status: 404 | 401, reason: string): NextResponse {
  const headers = { 'x-surface-deny': reason, 'cache-control': NO_STORE };
  return status === 401
    ? NextResponse.json({ error: 'Unauthorized' }, { status, headers })
    : new NextResponse('Not Found', {
        status,
        headers: { ...headers, 'content-type': 'text/plain; charset=utf-8' },
      });
}

// Next's middleware adapter parses the Location of any response with `new URL()`, so a
// relative Location 500s. `target` is therefore always absolute (built from the request's
// own origin for same-origin redirects, from PANEL_ORIGIN for public -> panel).
function redirect(target: URL | string, status: 307 | 308, reason: string): NextResponse {
  const res = NextResponse.redirect(target, status);
  res.headers.set('x-surface-deny', reason);
  res.headers.set('cache-control', NO_STORE);
  return res;
}

function sameOrigin(request: NextRequest, pathname: string, search = ''): URL {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = search;
  return url;
}

function handlePublic(request: NextRequest, pathname: string): NextResponse {
  const { search } = request.nextUrl;

  // The marketing site is read-only: anything but GET/HEAD is not for us.
  if (request.method !== 'GET' && request.method !== 'HEAD') return deny(404, 'public');

  if (pathname === '/') {
    // app/page.tsx is the panel's `/`; the landing lives at the physical path /landing.
    const target = request.nextUrl.clone();
    target.pathname = '/landing';
    return NextResponse.rewrite(target);
  }
  if (pathname === '/landing' || pathname === '/landing/') {
    return redirect(sameOrigin(request, '/', search), 308, 'public-landing');
  }
  if (pathname === '/signin' || pathname === '/signup') {
    // Old links keep working, but sign-in/up exist only on the panel origin.
    return redirect(`${getPanelOrigin()}${pathname}${search}`, 308, 'public-auth');
  }
  if (isAllowed(PUBLIC_ALLOW, pathname)) return NextResponse.next();
  return deny(404, 'public');
}

async function handlePanel(request: NextRequest, pathname: string): Promise<NextResponse> {
  const robots = (res: NextResponse): NextResponse => {
    res.headers.set('x-robots-tag', 'noindex, nofollow');
    return res;
  };

  // The marketing page must not exist (as duplicate content) on the panel host.
  if (matchesPrefix(pathname, '/landing')) return robots(deny(404, 'panel-landing'));

  const isApi = matchesPrefix(pathname, '/api');
  const anonymous = isAllowed(PANEL_ANON_ALLOW, pathname);
  const guestOnly = PANEL_GUEST_ONLY_PAGES.some((p) => matchesPrefix(pathname, p));

  // Only these routes need to know who the caller is. Anonymous API routes do not
  // get a token lookup (they do their own checking).
  if (anonymous && !guestOnly) return robots(NextResponse.next());

  let token: Awaited<ReturnType<typeof getToken>> = null;
  try {
    token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET });
  } catch {
    token = null; // fail closed: an unreadable token is no token
  }

  if (anonymous) {
    // /signin, /signup: a signed-in user goes to the app instead.
    if (token) return robots(redirect(sameOrigin(request, '/'), 307, 'panel-guest-only'));
    return robots(NextResponse.next());
  }

  if (!token) {
    if (isApi) return robots(deny(401, 'panel-401'));
    const loginUrl = sameOrigin(request, '/signin');
    loginUrl.searchParams.set('callbackUrl', `${pathname}${request.nextUrl.search}`);
    return robots(redirect(loginUrl, 307, 'panel-signin'));
  }

  if (PANEL_ADMIN_PREFIXES.some((p) => matchesPrefix(pathname, p)) && token.role !== 'ADMIN') {
    return robots(redirect(sameOrigin(request, '/'), 307, 'panel-admin'));
  }

  return robots(NextResponse.next());
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const surface = getSurface(request.headers.get('host'));

  if (isSuspiciousPath(pathname)) {
    const res = deny(404, 'bad-path');
    if (surface === 'panel') res.headers.set('x-robots-tag', 'noindex, nofollow');
    return res;
  }

  return surface === 'public' ? handlePublic(request, pathname) : handlePanel(request, pathname);
}

// Everything except Next's own static assets; the function above decides the rest, so
// /api/* is covered too (it used to be excluded wholesale).
export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
