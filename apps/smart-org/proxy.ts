// Source: apps/etebar/proxy.ts (Next.js 16 renamed middleware.ts -> proxy.ts)
import { NextResponse, type NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(req: NextRequest) {
  // NEXTAUTH_URL ست نیست (ورود از چند آدرس) ⇒ getToken خودش فرض می‌کند کوکی
  // ناامن است؛ پشت HTTPS ی 3090 کوکی `__Secure-` است و بدون این هیچ‌وقت پیدا نمی‌شد.
  const token = await getToken({
    req,
    secret: process.env.NEXTAUTH_SECRET,
    secureCookie: req.nextUrl.protocol === 'https:',
  })
  const isLoggedIn = !!token

  const { pathname } = req.nextUrl
  const isAuthPage = pathname.startsWith('/login')
  const isDashboard = pathname.startsWith('/dashboard')
  const isApiRoute = pathname.startsWith('/api')
  const isApiAuth = pathname.startsWith('/api/auth')
  // مسیرهای عمومی (بدون session) — فاز ۰ مصرف‌کننده‌ای ندارد، برای فازهای بعد نگه داشته شده
  const isPublicApi = pathname.startsWith('/api/public')

  // ریشه لندینگ ندارد (کارت ۵ ی pack ی demo) ⇒ وارد شده: /dashboard، وگرنه: /login.
  if (pathname === '/') {
    return NextResponse.redirect(new URL(isLoggedIn ? '/dashboard' : '/login', req.nextUrl))
  }

  if (isAuthPage && isLoggedIn) return NextResponse.redirect(new URL('/dashboard', req.nextUrl))
  if (isDashboard && !isLoggedIn) {
    const loginUrl = new URL('/login', req.nextUrl)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }
  if (isApiRoute && !isApiAuth && !isPublicApi && !isLoggedIn) {
    return new NextResponse(JSON.stringify({ success: false, error: 'unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return NextResponse.next()
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|fonts/).*)'] }

export default middleware
