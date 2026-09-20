// Source: apps/etebar/proxy.ts (Next.js 16 renamed middleware.ts -> proxy.ts)
import { NextResponse, type NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'

export async function middleware(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  const isLoggedIn = !!token

  const { pathname } = req.nextUrl
  const isAuthPage = pathname.startsWith('/login') || pathname.startsWith('/reset-password')
  const isDashboard = pathname.startsWith('/dashboard')
  const isApiRoute = pathname.startsWith('/api')
  // /api/auth/** شامل NextAuth + identify/login-otp/forgot-password می‌شود — همه بدون session لازمند
  const isApiAuth = pathname.startsWith('/api/auth')
  const isPublicApi = pathname.startsWith('/api/public')
  // /api/cron خودش با CRON_SECRET (رجوع به @atlas/scheduler) احراز هویت می‌شود، نه session کاربر —
  // فراخوانی از کرون سطح سرور، بدون کوکی
  const isCronApi = pathname.startsWith('/api/cron')

  // عکس پرسنلی رزومه (bucket=lawyer-photos) از مسیر قدیمی /api/files/... — که این
  // میدلور پشت سشن می‌بندد — به مسیر عمومی جدید /api/public/files/... هدایت می‌شود.
  // این باکت از ابتدا قرار بود عمومی باشد (بازدیدکننده‌ی ناشناس + خزنده‌ی گوگل باید
  // عکس رزومه‌ی منتشرشده را ببینند، بند ۴ پیوست قرارداد) ولی قبلاً این‌جا فراموش شده
  // بود و ۴۰۱ می‌گرفت. ریدایرکت (نه فقط استثنا در چک زیر) عمداً است: لینک‌های قدیمی
  // ذخیره‌شده در دیتابیس/کش مرورگر/ایندکس گوگل هم باید کار کنند، نه فقط درخواست‌های
  // تازه — چه بازدیدکننده وارد شده باشد چه نه، پس این بلوک قبل از چک isLoggedIn است.
  if (pathname.startsWith('/api/files/lawyer-photos/')) {
    const rest = pathname.slice('/api/files/'.length)
    const redirectUrl = new URL(`/api/public/files/${rest}`, req.nextUrl)
    redirectUrl.search = req.nextUrl.search
    return NextResponse.redirect(redirectUrl, 308)
  }

  if (isAuthPage && isLoggedIn) return NextResponse.redirect(new URL('/dashboard', req.nextUrl))
  if (isDashboard && !isLoggedIn) {
    const loginUrl = new URL('/login', req.nextUrl)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }
  if (isApiRoute && !isApiAuth && !isPublicApi && !isCronApi && !isLoggedIn) {
    return new NextResponse(JSON.stringify({ success: false, error: 'unauthorized' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    })
  }

  return NextResponse.next()
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico|fonts/).*)'] }

export default middleware
