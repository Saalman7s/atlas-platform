import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/bonyad/lib/hosting/db'
import { getTenantScope } from '@/bonyad/lib/hosting/tenant-scope'
import { createUserSchema } from '@/bonyad/lib/hosting/validations/user'
import { createUser, listUsers } from '@/bonyad/lib/hosting/services/user-service'

export async function GET(req: NextRequest) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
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
  if (user.role !== Role.ADMIN && user.role !== Role.SUPERADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const parsed = createUserSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  let created
  try {
    created = await createUser(tenantId, parsed.data)
  } catch (error) {
    if (error instanceof Error && error.message === 'USER_ALREADY_IN_ORGANIZATION') {
      return NextResponse.json({ success: false, error: 'این کاربر از قبل عضو مجموعه است' }, { status: 409 })
    }
    if (error instanceof Error && error.message === 'PASSWORD_REQUIRED') {
      return NextResponse.json({ success: false, error: 'برای حساب جدید رمز اولیه لازم است' }, { status: 422 })
    }
    throw error
  }
  return NextResponse.json({ success: true, data: created }, { status: 201 })
}
