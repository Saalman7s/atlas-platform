import { NextResponse, type NextRequest } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { db } from '@/lib/db'
import { restricted } from '@/lib/governance/tabs'

export const config = { matcher: ['/dashboard/:path*', '/api/:path*'] }

export async function proxy(req: NextRequest) {
  let path: string
  try { path = decodeURIComponent(req.nextUrl.pathname) } catch { return new NextResponse(null, { status: 400 }) }
  if (path === '/dashboard/access-denied' || path === '/api/health' || path.startsWith('/api/auth/')) return NextResponse.next()
  const token = await getToken({ req })
  if (!token) return NextResponse.next() // Existing public routes and session guards remain authoritative.
  const api = path.startsWith('/api/')
  const deny = () => api
    ? NextResponse.json({ error: 'شما به این بخش دسترسی ندارید.', code: 'ACCESS_DENIED' }, { status: 403, headers: { 'Cache-Control': 'private, no-store' } })
    : NextResponse.redirect(new URL('/dashboard/access-denied', process.env.NEXTAUTH_URL || req.url), { status: 303, headers: { 'Cache-Control': 'private, no-store' } })
  if (typeof token.id !== 'string' || !token.id) return deny()
  try {
    const user = await db.user.findUnique({ where: { id: token.id }, select: {
      isActive: true, accountStatus: true, deniedTabs: true, role: true, isSuperuser: true,
    } })
    if (!user?.isActive || user.accountStatus !== 'active') return deny()
    if (/^\/dashboard\/admin(?:\/|$)/.test(path) && !user.isSuperuser && user.role !== 'admin') return deny()
    if (restricted(path, user.deniedTabs)) return deny()
    return NextResponse.next()
  } catch {
    return NextResponse.json({ error: 'بررسی دسترسی موقتاً ممکن نیست.' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
