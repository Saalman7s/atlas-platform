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

  if (isAuthPage && isLoggedIn) return NextResponse.redirect(new URL("/dashboard", req.nextUrl))
  if (isDashboard && !isLoggedIn) return NextResponse.redirect(new URL("/login", req.nextUrl))
  if (isApiRoute && !isApiAuth && !isApiHealth && !isLoggedIn)
    return new NextResponse(JSON.stringify({ error: "unauthorized" }), { status: 401, headers: { "Content-Type": "application/json" } })

  return NextResponse.next()
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico|fonts/).*)"] }

export default middleware
