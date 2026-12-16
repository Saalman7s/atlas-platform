import { NextResponse } from 'next/server'
import { revokeRefreshToken } from '@/lib/mobile-auth'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  revokeRefreshToken(body?.refreshToken)
  return NextResponse.json({ ok: true })
}
