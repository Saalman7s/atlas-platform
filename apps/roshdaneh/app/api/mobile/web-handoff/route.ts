import { NextResponse } from 'next/server'
import { issueHandoffCode, loadMobileTenants, loadMobileUser, verifyAccessToken } from '@/lib/mobile-auth'

function safeNext(value: unknown): string {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/dashboard'
  return value
}

export async function POST(request: Request) {
  const payload = verifyAccessToken(request)
  if (!payload) return NextResponse.json({ error: 'نشست معتبر نیست.' }, { status: 401 })
  const body = await request.json().catch(() => null)
  const user = await loadMobileUser(payload.sub)
  if (!user) return NextResponse.json({ error: 'حساب کاربری غیرفعال است.' }, { status: 403 })

  const tenants = await loadMobileTenants(user.id, user.organizationId)
  const requestedTenantId = typeof body?.tenantId === 'string' ? body.tenantId : null
  let tenantId = requestedTenantId ?? payload.organizationId ?? user.organizationId
  if (requestedTenantId && !tenants.some((tenant) => tenant.id === requestedTenantId)) {
    return NextResponse.json({ error: 'دسترسی به این سازمان ندارید.' }, { status: 403 })
  }
  if (!tenantId && tenants.length > 0) tenantId = tenants[0].id

  const { code, expiresInSeconds } = issueHandoffCode({
    userId: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    organizationId: tenantId,
  })
  const next = safeNext(body?.next)
  return NextResponse.json({
    code,
    next,
    expiresInSeconds,
    url: `/auth/handoff?code=${encodeURIComponent(code)}&next=${encodeURIComponent(next)}`,
  })
}
