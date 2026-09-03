import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

/**
 * احراز هویت کالاپیکس — **deny-by-default**.
 *
 * برخلاف `apps/aatilis-panel/middleware.ts` که فهرست صریحی از مسیرهای محافظت‌شده
 * دارد، اینجا هرچه در فهرست عمومی زیر نباشد نیاز به لاگین دارد. دلیلش این است که
 * تا امروز این اپ **هیچ** احراز هویتی نداشت و به همین خاطر روی پروداکشن مجبور بود
 * پشت `127.0.0.1` بماند؛ با allowlist، اضافه‌شدن یک صفحهٔ جدید در آینده به‌صورت
 * خاموش بدون محافظت می‌ماند. با deny-by-default، فراموش‌کردن یعنی «بسته»، نه «باز».
 */

/** مسیرهایی که عمداً بدون لاگین در دسترس‌اند. */
const PUBLIC_PATHS = [
  '/login',
  // خودِ NextAuth — بدون این، لاگین ممکن نیست (حلقهٔ بی‌نهایت redirect).
  '/api/auth',
  // HEALTHCHECK داکر این را می‌زند و session ندارد.
  '/api/health',
]

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const token = await getToken({ req: request, secret: process.env.NEXTAUTH_SECRET })

  if (isPublic(pathname)) {
    // کاربر لاگین‌کرده نباید دوباره صفحهٔ ورود را ببیند.
    if (pathname === '/login' && token) {
      return NextResponse.redirect(new URL('/dashboard', request.url))
    }
    return NextResponse.next()
  }

  if (token) return NextResponse.next()

  // پروکسی API با ۴۰۱ جواب می‌دهد، نه redirect — وگرنه fetch‌های کلاینت به‌جای خطا،
  // HTML صفحهٔ لاگین را می‌گیرند و با یک ParseError مبهم شکست می‌خورند.
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ ok: false, error: 'برای این عملیات باید وارد شوید' }, { status: 401 })
  }

  const loginUrl = new URL('/login', request.url)
  loginUrl.searchParams.set('callbackUrl', pathname)
  return NextResponse.redirect(loginUrl)
}

export const config = {
  matcher: [
    // همه‌چیز به‌جز دارایی‌های استاتیک Next و فایل‌های داخل public/.
    // ⚠️ `api` عمداً اینجا مستثنا **نشده** — پروکسی `/api/kalapix/*` دقیقاً همان
    // چیزی است که باید محافظت شود.
    '/((?!_next/static|_next/image|favicon.ico|media).*)',
  ],
}
