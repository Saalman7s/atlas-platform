import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    const { nextUrl, nextauth } = req
    const isLoggedIn = !!nextauth.token

    const isAuthPage =
      nextUrl.pathname.startsWith("/login") ||
      nextUrl.pathname.startsWith("/register") ||
      nextUrl.pathname.startsWith("/error")

    const isDashboard = nextUrl.pathname.startsWith("/dashboard")
    const isApiRoute = nextUrl.pathname.startsWith("/api")
    const isApiAuth = nextUrl.pathname.startsWith("/api/auth")

    if (isAuthPage && isLoggedIn) {
      return NextResponse.redirect(new URL("/dashboard", nextUrl))
    }

    if (isApiRoute && !isApiAuth && !isLoggedIn) {
      return new NextResponse(JSON.stringify({ error: "unauthorized" }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      })
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized({ token, req }) {
        const { pathname } = req.nextUrl
        if (pathname.startsWith("/dashboard")) return !!token
        return true
      },
    },
  }
)

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|fonts/).*)"],
}
