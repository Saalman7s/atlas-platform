import { NextRequest, NextResponse } from 'next/server'
import { requireTenant } from '@/lib/current-user'
import { createStaff, listStaff } from '@/lib/staff/staff-service'
import { createStaffSchema } from '@/lib/staff/validation'

/** GET /api/staff — لیست کارکنان دفتر (STAFF) مؤسسه به‌همراه دسترسی‌های فعلی */
export async function GET() {
  const { user, tenantId } = await requireTenant()
  try {
    const staff = await listStaff(user, tenantId)
    return NextResponse.json({ success: true, staff })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    console.error('Staff GET error:', error)
    return NextResponse.json({ success: false, error: 'خطا در دریافت کارکنان' }, { status: 500 })
  }
}

/** POST /api/staff — تعریف کارمند جدید + دسترسی‌های اولیه (فقط سرپرست، capability: staff.manage) */
export async function POST(req: NextRequest) {
  const { user, tenantId } = await requireTenant()
  const body = await req.json()
  const parsed = createStaffSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json({ success: false, error: parsed.error.issues[0]?.message ?? 'ورودی نامعتبر' }, { status: 400 })
  }

  try {
    const result = await createStaff(user, tenantId, parsed.data)
    return NextResponse.json({
      success: true,
      membership: result.membership,
      user: { id: result.user.id, fullName: result.user.fullName, mobile: result.user.mobile },
      capabilities: result.capabilities,
    })
  } catch (error) {
    if (error instanceof Error && error.message === 'FORBIDDEN') {
      return NextResponse.json({ success: false, error: 'دسترسی ندارید' }, { status: 403 })
    }
    if (error instanceof Error && error.message === 'MOBILE_TAKEN') {
      return NextResponse.json({ success: false, error: 'این شماره موبایل قبلاً ثبت شده است' }, { status: 409 })
    }
    console.error('Staff POST error:', error)
    return NextResponse.json({ success: false, error: 'خطا در ثبت کارمند' }, { status: 500 })
  }
}
