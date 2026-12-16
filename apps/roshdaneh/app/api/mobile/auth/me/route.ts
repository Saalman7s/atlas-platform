import { NextResponse } from 'next/server'
import { loadMobileTenants, loadMobileUser, verifyAccessToken } from '@/lib/mobile-auth'

export async function GET(request: Request) {
  const payload = verifyAccessToken(request)
  if (!payload) return NextResponse.json({ error: 'نشست معتبر نیست.' }, { status: 401 })
  const user = await loadMobileUser(payload.sub)
  if (!user) return NextResponse.json({ error: 'حساب کاربری غیرفعال است.' }, { status: 403 })
  const tenants = await loadMobileTenants(user.id, user.organizationId)
  return NextResponse.json({ user, tenants })
}
