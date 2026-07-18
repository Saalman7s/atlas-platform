import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { personnelVerifySchema } from '@/lib/validations/personnel-auth'
import { personnelNameMatches } from '@/lib/utils/personnel-name-match'

/**
 * POST /api/auth/personnel/verify
 * مرحله‌ی ۱ ثبت‌نام پرسنل: بررسی وجود پرسنل
 * - mode=CODE: کد پرسنلی + نام (رسمی/قراردادی)
 * - mode=NATIONAL: کد ملی + نام (ارکان ثالث — معمولاً کد پرسنلی داخلی ندارند)
 *
 * موبایل دیگر شرط جستجو نیست — چون بسیاری از رکوردها موقع ایمپورت موبایل نداشتند؛
 * نام برای تایید هویت استفاده می‌شود و اگر Personnel.mobile از قبل خالی باشد، در
 * POST /api/auth/personnel/register همین موبایل روی رکورد ثبت می‌شود.
 */
export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null)
  const parsed = personnelVerifySchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { mobile, firstName, lastName } = parsed.data
  const identifierWhere = parsed.data.mode === 'CODE'
    ? { personnelCode: parsed.data.personnelCode }
    : { nationalCode: parsed.data.nationalCode }

  const personnel = await db.personnel.findFirst({
    where: { ...identifierWhere, deletedAt: null },
    include: { organization: { select: { name: true } } },
  })

  if (!personnel || !personnelNameMatches(firstName, lastName, personnel.firstName, personnel.lastName)) {
    return NextResponse.json({ success: false, error: 'PERSONNEL_NOT_FOUND' }, { status: 404 })
  }
  if (personnel.status === 'INACTIVE') {
    return NextResponse.json({ success: false, error: 'PERSONNEL_INACTIVE' }, { status: 403 })
  }
  if (personnel.userId) {
    return NextResponse.json({ success: false, error: 'ALREADY_REGISTERED' }, { status: 409 })
  }
  // اگر رکورد از قبل موبایل ثبت‌شده دارد، باید با موبایل واردشده یکسان باشد — کسی نمی‌تواند
  // صرفاً با دانستن نام و کد، موبایل رکورد یک نفر دیگر را overwrite کند
  if (personnel.mobile && personnel.mobile !== mobile) {
    return NextResponse.json({ success: false, error: 'MOBILE_MISMATCH' }, { status: 409 })
  }

  return NextResponse.json({
    success: true,
    personnelId: personnel.id,
    firstName: personnel.firstName,
    lastName: personnel.lastName,
    organizationName: personnel.organization.name,
  })
}
