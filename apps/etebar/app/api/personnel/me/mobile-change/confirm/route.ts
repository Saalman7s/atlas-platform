import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireSession } from '@/lib/api-helpers'
import { mobileChangeConfirmSchema } from '@/lib/validations/personnel-auth'
import { verifyOTP } from '@/lib/otp'
import { wasRecentlyVerified } from '@/lib/identity/verify-personnel'
import { normalizeNationalCode } from '@atlas/kyc/utils'

/**
 * POST /api/personnel/me/mobile-change/confirm (IDENTITY_VERIFICATION.md §۷.۶)
 * به کلاینت اعتماد نمی‌شود — آخرین چک `MOBILE_OWNERSHIP` `MATCHED` با همین پرسنل/موبایل جدید
 * در ۳۰ دقیقهٔ اخیر از دیتابیس خوانده می‌شود. بعد از موفقیت خروج اجباری لازم است چون JWT
 * فعلی شمارهٔ قدیم را دارد و همهٔ endpointهای «پرسنلِ خودم» با آن پیدا می‌شوند.
 */
export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const personnel = await db.personnel.findFirst({
    where: {
      OR: [...(user.phone ? [{ mobile: user.phone }] : []), ...(user.email ? [{ email: user.email }] : [])],
      deletedAt: null,
    },
  })
  if (!personnel || !personnel.nationalCode) return jsonError('اطلاعات پرسنلی شما یافت نشد', 404)

  const parsed = mobileChangeConfirmSchema.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)
  const { newMobile, otpCode } = parsed.data

  const otpResult = await verifyOTP(newMobile, otpCode)
  if (!otpResult.ok) return jsonError(otpResult.error, 400)

  const recent = await wasRecentlyVerified({
    personnelId: personnel.id,
    nationalCode: personnel.nationalCode,
    mobile: newMobile,
    context: 'MOBILE_CHANGE',
    checks: ['MOBILE_OWNERSHIP'],
  })
  if (!recent.verified) return jsonError('احراز مالکیت شماره منقضی شده — از ابتدا شروع کنید', 400)

  const [dupUser, dupPersonnel] = await Promise.all([
    db.user.findFirst({ where: { phone: newMobile } }),
    db.personnel.findFirst({ where: { mobile: newMobile, deletedAt: null, id: { not: personnel.id } } }),
  ])
  if (dupUser || dupPersonnel) return jsonError('این شماره موبایل قبلاً برای حساب دیگری ثبت شده است', 409)

  const previousMobile = personnel.mobile

  await db.$transaction(async (tx) => {
    if (personnel.userId) await tx.user.update({ where: { id: personnel.userId }, data: { phone: newMobile } })
    await tx.personnel.update({
      where: { id: personnel.id },
      data: {
        mobile: newMobile,
        mobileVerifiedAt: new Date(),
        mobileVerifiedNumber: newMobile,
        mobileVerifiedNationalCode: normalizeNationalCode(personnel.nationalCode!),
      },
    })
    await tx.activityLog.create({
      data: {
        userId: user.id,
        userEmail: user.email ?? '',
        action: 'UPDATE',
        entity: 'Personnel',
        entityId: personnel.id,
        description: `تغییر شمارهٔ موبایل حساب (شمارهٔ قبلی: ${previousMobile ? `***${previousMobile.slice(-4)}` : 'نامشخص'})`,
      },
    })
  })

  return NextResponse.json({ success: true, requireReLogin: true })
}
