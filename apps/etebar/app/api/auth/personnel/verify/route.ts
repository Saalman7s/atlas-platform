import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { personnelVerifySchema } from '@/lib/validations/personnel-auth'

/**
 * POST /api/auth/personnel/verify
 * مرحله‌ی ۱ ثبت‌نام پرسنل: بررسی وجود پرسنل با کد پرسنلی + کد ملی + موبایل
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = personnelVerifySchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { personnelCode, nationalCode, mobile } = parsed.data

  const personnel = await db.personnel.findFirst({
    where: { personnelCode, nationalCode, mobile, deletedAt: null },
    include: { organization: { select: { name: true } } },
  })

  if (!personnel) {
    return NextResponse.json({ success: false, error: 'PERSONNEL_NOT_FOUND' }, { status: 404 })
  }
  if (personnel.status === 'INACTIVE') {
    return NextResponse.json({ success: false, error: 'PERSONNEL_INACTIVE' }, { status: 403 })
  }
  if (personnel.userId) {
    return NextResponse.json({ success: false, error: 'ALREADY_REGISTERED' }, { status: 409 })
  }

  return NextResponse.json({
    success: true,
    personnelId: personnel.id,
    firstName: personnel.firstName,
    lastName: personnel.lastName,
    organizationName: personnel.organization.name,
  })
}
