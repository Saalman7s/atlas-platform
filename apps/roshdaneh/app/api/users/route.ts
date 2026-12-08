import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/mizban-db'
import { getTenantScope } from '@/lib/tenant-scope'
import { createUserSchema } from '@/lib/validations/user'
import { createUser, findUserByUsername, listUsers } from '@/lib/services/user-service'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { searchParams } = new URL(req.url)
  const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10) || 1)
  const pageSize = Math.min(100, Math.max(1, parseInt(searchParams.get('pageSize') ?? '10', 10) || 10))
  const search = searchParams.get('search')?.trim() ?? ''

  const result = await listUsers(tenantId, { page, pageSize, search })
  return NextResponse.json({
    success: true,
    data: { ...result, viewerIsPrimaryAdmin: user.id === result.primaryAdminId },
  })
}

export async function POST(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = createUserSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  const existing = await findUserByUsername(parsed.data.username)
  if (existing) {
    return NextResponse.json({ success: false, error: 'این نام کاربری قبلاً استفاده شده است' }, { status: 409 })
  }

  const created = await createUser(tenantId, parsed.data)
  return NextResponse.json({ success: true, data: created }, { status: 201 })
}
