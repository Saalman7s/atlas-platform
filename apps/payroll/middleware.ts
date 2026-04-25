import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { jwtVerify } from 'jose'

const JWT_SECRET = new TextEncoder().encode(
  process.env.NEXTAUTH_SECRET || 'fallback-secret-key'
)

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Dashboard routes - require manager authentication
  if (pathname.startsWith('/dashboard')) {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    })

    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    return NextResponse.next()
  }

  // Portal routes - require personnel authentication
  if (pathname.startsWith('/portal')) {
    const personnelToken = request.cookies.get('personnel_token')?.value

    if (!personnelToken) {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    try {
      await jwtVerify(personnelToken, JWT_SECRET)
      return NextResponse.next()
    } catch {
      return NextResponse.redirect(new URL('/login', request.url))
    }
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/dashboard/:path*', '/portal/:path*'],
}
