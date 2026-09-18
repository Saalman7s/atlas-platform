import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { updateStaffGrants } from '@/lib/staff/staff-service'
import { updateStaffGrantsSchema } from '@/lib/staff/validation'

/** PATCH /api/staff/[membershipId] — جایگزینی کامل دسترسی‌های یک کارمند (staff.manage) */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ membershipId: string }> }) {
  const { user, tenantId } = await requireTenant()
  const { membershipId } = await params
  const body = await req.json()
  const parsed = updateStaffGrantsSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const capabilities = await updateStaffGrants(user, tenantId, membershipId, parsed.data.capabilities)
    return NextResponse.json({ success: true, capabilities })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'NOT_FOUND') {
      return NextResponse.json({ success: false, error: 'کارمند یافت نشد' }, { status: 404 })
    }
    console.error('Staff PATCH error:', error)
    return NextResponse.json({ success: false, error: 'خطا در به‌روزرسانی دسترسی‌ها' }, { status: 500 })
  }
}
