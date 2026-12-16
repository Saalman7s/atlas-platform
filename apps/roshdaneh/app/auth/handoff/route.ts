import { NextResponse } from 'next/server'
import { encode } from 'next-auth/jwt'
import type { Role } from '@prisma/bonyad-roshd-client'
import { redeemHandoffCode } from '@/lib/mobile-auth'

function safeNext(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//')) return '/dashboard'
  return value
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const record = redeemHandoffCode(url.searchParams.get('code'))
  const next = safeNext(url.searchParams.get('next'))
  if (!record) {
    return NextResponse.redirect(new URL('/login?error=handoff', request.url))
  }

  const secret = process.env.NEXTAUTH_SECRET
  if (!secret) return NextResponse.json({ error: 'NEXTAUTH_SECRET تنظیم نشده است.' }, { status: 500 })

  const token = await encode({
    token: {
      id: record.userId,
      sub: record.userId,
      name: record.name,
      email: record.email,
      phone: record.phone ?? undefined,
      role: record.role as Role,
      actualRole: record.role as Role,
      viewMode: 'admin',
      organizationId: record.organizationId ?? undefined,
      lastLoginAt: new Date().toISOString(),
    },
    secret,
    maxAge: 30 * 24 * 60 * 60,
  })

  const secure = (process.env.NEXTAUTH_URL ?? '').startsWith('https://')
  const cookieName = secure ? '__Secure-next-auth.session-token' : 'next-auth.session-token'
  const response = NextResponse.redirect(new URL(next, request.url))
  response.cookies.set(cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure,
    path: '/',
    maxAge: 30 * 24 * 60 * 60,
  })
  return response
}
