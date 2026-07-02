import { NextRequest, NextResponse } from 'next/server'
import { Role } from '@/lib/db'
import { getTenantScope } from '@/lib/tenant-scope'
import { updateUserStatusSchema } from '@/lib/validations/user'
import { setUserActive } from '@/lib/services/user-service'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { user, tenantId } = await getTenantScope()
  if (!tenantId) return NextResponse.json({ success: false, error: 'مستأجر مشخص نشده' }, { status: 400 })
  if (user.role !== Role.ADMIN) {
    return NextResponse.json({ success: false, error: 'دسترسی غیرمجاز' }, { status: 403 })
  }

  const { id } = await params
  if (id === user.id) {
    return NextResponse.json({ success: false, error: 'نمی‌توانید وضعیت حساب خودتان را تغییر دهید' }, { status: 400 })
  }

  const parsed = updateUserStatusSchema.safeParse(await req.json())
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'داده نامعتبر' }, { status: 422 })
  }

  try {
    const updated = await setUserActive(tenantId, id, parsed.data.active)
    return NextResponse.json({ success: true, data: updated })
  } catch {
    return NextResponse.json({ success: false, error: 'کاربر یافت نشد' }, { status: 404 })
  }
}
