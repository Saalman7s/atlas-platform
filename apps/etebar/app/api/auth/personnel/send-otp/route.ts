import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError } from '@/lib/api-helpers'
import { personnelSendOtpSchema } from '@/lib/validations/personnel-auth'
import { sendOTP } from '@/lib/otp'
import { getEnrollmentSettings, isRegistrationClosed, enrollmentClosedMessage, enrollmentClosedResponse } from '@/lib/settings/enrollment-deadline'

/**
 * POST /api/auth/personnel/send-otp
 * مرحله‌ی ۲ ثبت‌نام پرسنل: ارسال OTP به موبایل — بعد از تایید مرحله‌ی ۱
 */
export async function POST(req: NextRequest) {
  // گیت مهلت ثبت‌نام — مرحله‌ی ۲ مسیر ثبت‌نام پرسنل شاغل
  const enrollmentSettings = await getEnrollmentSettings()
  if (isRegistrationClosed(enrollmentSettings)) {
    return enrollmentClosedResponse(enrollmentClosedMessage(enrollmentSettings))
  }

  const body = await req.json().catch(() => null)
  const parsed = personnelSendOtpSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'داده نامعتبر', 422)

  const { personnelId, mobile } = parsed.data

  const personnel = await db.personnel.findUnique({ where: { id: personnelId } })
  if (!personnel || personnel.deletedAt || (personnel.mobile && personnel.mobile !== mobile)) {
    return jsonError('اطلاعات پرسنل مطابقت ندارد', 400)
  }
  if (personnel.userId) return jsonError('این پرسنل قبلاً ثبت‌نام کرده است', 409)

  const result = await sendOTP(mobile)
  if (!result.ok) return jsonError(result.error, 400)

  return NextResponse.json({
    success: true,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  })
}
