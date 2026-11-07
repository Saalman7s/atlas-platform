import { NextResponse } from 'next/server'
import { getEnrollmentSettings, isRegistrationClosed, isPurchaseClosed, enrollmentClosedMessage } from '@/lib/settings/enrollment-deadline'

/**
 * GET /api/auth/enrollment-status
 * خواندن وضعیت مهلت ثبت‌نام/خرید — عمومی (بدون نیاز به نشست)؛ حداقل اطلاعات لازم برای UI.
 * زیر /api/auth قرار دارد که در proxy.ts از بررسی نشست مستثناست.
 *
 * پاسخ: { registrationClosed, purchaseClosed, message }
 */
export async function GET() {
  const settings = await getEnrollmentSettings()
  return NextResponse.json({
    registrationClosed: isRegistrationClosed(settings),
    purchaseClosed: isPurchaseClosed(settings),
    message: enrollmentClosedMessage(settings),
  })
}
