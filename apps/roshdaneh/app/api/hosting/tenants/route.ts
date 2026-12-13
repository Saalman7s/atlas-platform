import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { requireAuth } from '@/bonyad/lib/hosting/current-user'
import { createTenantSchema } from '@/bonyad/lib/hosting/validations/tenant'
import { assertVerifiedPlatformAdministrator } from '@/lib/governance/foundation-admin'
import { governanceResponse } from '@/lib/governance/errors'
import { createTenant, listTenants } from '@/bonyad/lib/hosting/services/tenant-service'

export async function GET(req: NextRequest) {
  const user = await requireAuth()
  if (user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  try { await assertVerifiedPlatformAdministrator(user.id) }
  catch (error) { return governanceResponse(error) ?? NextResponse.json({ error: 'دسترسی قابل بررسی نیست.' }, { status: 503 }) }
  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '10', 10) || 10))
  const search = searchParams.get('search')?.trim() ?? ''

  const result = await listTenants({ page, pageSize, search })
  return NextResponse.json({ success: true, data: result })
}

export async function POST(req: NextRequest) {
  const user = await requireAuth()
  if (user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const body = await req.json().catch(() => null)
  const parsed = createTenantSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  try {
    const created = await createTenant(parsed.data, user.id, body?.reauthPassword)
    return NextResponse.json({ success: true, data: created }, { status: 201 })
  } catch (error) {
    return governanceResponse(error) ?? NextResponse.json({ error: 'ایجاد مجموعه انجام نشد.' }, { status: 500 })
  }
}
