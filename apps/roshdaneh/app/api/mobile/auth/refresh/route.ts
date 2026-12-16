import { NextResponse } from 'next/server'
import { loadMobileTenants, rotateRefreshToken } from '@/lib/mobile-auth'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const tokens = await rotateRefreshToken(body?.refreshToken)
  if (!tokens) return NextResponse.json({ error: 'نشست منقضی شده است؛ دوباره وارد شوید.' }, { status: 401 })
  const tenants = await loadMobileTenants(tokens.user.id, tokens.user.organizationId)
  return NextResponse.json({ ...tokens, tenants })
}
