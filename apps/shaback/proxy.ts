import { type NextFetchEvent, NextResponse } from 'next/server';
import type { NextRequest } from 'next/server'; 

// مسیرهای غیرفعال شده
const DISABLED_PREFIXES = [
  '/components',
  '/i18n-test',
  '/network',
  '/public-profile',
  '/store-admin',
  '/store-client',
  '/user-management',
  '/auth/get-started',
  '/auth/welcome-message',
  '/account/integrations',
  '/account/invite-a-friend',
  '/account/support',
];

// مسیرهای عمومی که نیاز به احراز هویت ندارند
const PUBLIC_PATHS = [
  '/signin',
  '/signup',
  '/verify-otp',
  '/reset-password',
  '/eitaa',
  '/oauth',
  '/auth/account-deactivated',
  '/api',
];

export default async function proxy(
  request: NextRequest,
  event: NextFetchEvent
) {
  const path = request.nextUrl.pathname;

  // چک کردن مسیرهای غیرفعال
  const isDisabled = DISABLED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`),
  );

  if (isDisabled) {
    return NextResponse.redirect(new URL('/', request.url));
  }

  // چک کردن مسیرهای عمومی
  const isPublicPath = PUBLIC_PATHS.some(
    (publicPath) => path === publicPath || path.startsWith(`${publicPath}/`),
  );

  if (isPublicPath) {
    return NextResponse.next();
  }

  // چک کردن وضعیت is_active کاربر
  const token = request.cookies.get('token')?.value;

  if (token) {
    try {
      // Decode JWT token (simple base64 decode of payload)
      const payload = JSON.parse(
        Buffer.from(token.split('.')[1], 'base64').toString()
      );

      // Check if user is inactive
      if (payload.is_active === false && path !== '/auth/account-deactivated') {
        return NextResponse.redirect(new URL('/auth/account-deactivated', request.url));
      }

      // If user is active but on account-deactivated page, redirect to home
      if (payload.is_active !== false && path === '/auth/account-deactivated') {
        return NextResponse.redirect(new URL('/', request.url));
      }
    } catch (error) {
      // If token is invalid, clear it and redirect to signin
      const response = NextResponse.redirect(new URL('/signin', request.url));
      response.cookies.delete('token');
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next|favicon.ico).*)'],
};
