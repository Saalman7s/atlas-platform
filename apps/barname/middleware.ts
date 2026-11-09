// Source: apps/payroll/middleware.ts (فقط شاخه‌ی /dashboard؛ شاخه‌ی /portal + jose و ثابت
// JWT_SECRET حذف شد — این اپ پرتال پرسنل ندارد.)
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  // /dashboard — نیاز به ورود. /track/** و / عمومی می‌مانند (کارت ۱۲) و در matcher نیستند.
  if (pathname.startsWith('/dashboard')) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    })

    if (!token) {
      // مسیر درخواستی حفظ می‌شود تا پس از ورود همان صفحه باز شود؛ صفحه‌ی ورود فقط
      // مسیرهای نسبی same-origin را می‌پذیرد (isSafeRedirect در app/(auth)/login/page.tsx).
      const loginUrl = new URL('/login', request.url)
      loginUrl.searchParams.set('callbackUrl', `${pathname}${search}`)
      return NextResponse.redirect(loginUrl)
    }

    return NextResponse.next()
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*'],
}
