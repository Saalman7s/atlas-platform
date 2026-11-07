import { NextResponse, type NextRequest } from "next/server"

export function middleware(req: NextRequest) {
  const token = req.cookies.get("next-auth.session-token") || req.cookies.get("__Secure-next-auth.session-token")
  const isLoggedIn = !!token

  const { pathname } = req.nextUrl
  const isAuthPage = pathname.startsWith("/login") || pathname.startsWith("/register") || pathname.startsWith("/error")
  const isDashboard = pathname.startsWith("/dashboard")
  const isApiRoute = pathname.startsWith("/api")
  const isApiAuth = pathname.startsWith("/api/auth")
  const isApiHealth = pathname.startsWith("/api/health")
  // بازگشت از درگاه زیبال همیشه کوکی نشست ندارد (اپ بانک/مرورگر دیگر روی موبایل) — بدون این، پرداختِ
  // کسرشده ۴۰۱ می‌گرفت و خرید PENDING می‌ماند. route خودش سمت سرور با زیبال verify می‌کند، نه با نشست.
  const isPaymentCallback = pathname === "/api/shares/payment-callback"

  // `/login?reason=…` (مثلاً absent از dashboard/layout.tsx) با session باز هم باید باز شود تا
  // صفحهٔ لاگین signOut کند و پیام را نشان دهد — وگرنه redirect حلقه‌ای به داشبورد می‌شود
  const isForcedLogout = pathname.startsWith("/login") && req.nextUrl.searchParams.has("reason")
  if (isAuthPage && isLoggedIn && !isForcedLogout) return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
  if (isDashboard && !isLoggedIn) {
    const callbackUrl = req.nextUrl.pathname + (req.nextUrl.search || '')
    const loginUrl = new URL("/login", req.nextUrl)
    loginUrl.searchParams.set('callbackUrl', callbackUrl)
    return NextResponse.redirect(loginUrl)
  }
  if (isApiRoute && !isApiAuth && !isApiHealth && !isPaymentCallback && !isLoggedIn)
    return new NextResponse(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } })

  // `x-pathname` را روی درخواست می‌گذاریم تا app/dashboard/layout.tsx (Server Component، بدون
  // دسترسی مستقیم به URL درخواست) بتواند مسیر را برای گیت احراز اجباری (ETB-M16-01) بخواند.
  const requestHeaders = new Headers(req.headers)
  requestHeaders.set('x-pathname', pathname)

  // Apply no-cache headers to auth pages
  const response = NextResponse.next({ request: { headers: requestHeaders } })
  if (isAuthPage) {
    response.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0')
  }

  return response
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|fonts/).*)"] }

export default middleware
