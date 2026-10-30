import { NextResponse } from 'next/server'
import { db } from '@/lib/db'

// ────────────────────────────────────────────────────────────────────────────
// تبدیل تاریخ میلادی به لحظه‌ی پایان روز به وقت تهران
// ────────────────────────────────────────────────────────────────────────────

/**
 * پایان روز به وقت تهران (UTC+3:30) برای تاریخ میلادی داده‌شده.
 *
 * فرمول TZ-ایمن (بدون toISOString، بدون Date constructor با رشته):
 *   midnightUTC = Date.UTC(year, month-1, day)   ← همیشه UTC صرف‌نظر از TZ محیط
 *   endOfDay_Tehran_seconds = 23*3600 + 59*60 + 59 = 86399
 *   tehranOffsetSeconds = 3*3600 + 30*60 = 12600
 *   cutoff_UTC = midnightUTC + (86399 - 12600) * 1000  =  midnightUTC + 73799_000 ms
 *
 * مثال: 1405/07/30 شمسی = 2026-10-21 میلادی
 *   → cutoff = 2026-10-21T20:29:59Z  (= 23:59:59 به وقت تهران)
 *
 * @param dateStr رشته‌ی Gregorian YYYY-MM-DD (خروجی JalaliDatePicker)
 */
export function deadlineCutoff(dateStr: string): Date {
  const parts = dateStr.split('-')
  if (parts.length !== 3) throw new Error(`deadlineCutoff: invalid dateStr "${dateStr}"`)
  const year = parseInt(parts[0], 10)
  const month = parseInt(parts[1], 10)
  const day = parseInt(parts[2], 10)
  if (isNaN(year) || isNaN(month) || isNaN(day)) throw new Error(`deadlineCutoff: non-numeric parts in "${dateStr}"`)
  const midnightUTC = Date.UTC(year, month - 1, day)
  // 23:59:59 تهران = 20:29:59 UTC → فاصله از midnight UTC همان روز = 73799 ثانیه
  return new Date(midnightUTC + 73799 * 1000)
}

// ────────────────────────────────────────────────────────────────────────────
// توابع خالص (pure) — ورودی map تنظیمات از دیتابیس
// ────────────────────────────────────────────────────────────────────────────

/**
 * آیا ثبت‌نام در لحظه‌ی `now` بسته است؟
 * - تاریخ خالی یا تیک خاموش → false (بی مهلت)
 * - تاریخ معتبر + تیک روشن + now > cutoff → true
 */
export function isRegistrationClosed(settings: Record<string, string>, now: Date = new Date()): boolean {
  if (settings['enrollment.closeRegistration'] !== 'true') return false
  const date = settings['enrollment.deadlineDate'] ?? ''
  if (!date) return false
  try {
    return now > deadlineCutoff(date)
  } catch {
    return false
  }
}

/**
 * آیا خرید سهم جدید در لحظه‌ی `now` بسته است؟
 * منطق دقیقاً مانند isRegistrationClosed ولی با تیک مستقل.
 */
export function isPurchaseClosed(settings: Record<string, string>, now: Date = new Date()): boolean {
  if (settings['enrollment.closePurchase'] !== 'true') return false
  const date = settings['enrollment.deadlineDate'] ?? ''
  if (!date) return false
  try {
    return now > deadlineCutoff(date)
  } catch {
    return false
  }
}

/**
 * پیام مهلت — مقدار پیکربندی‌شده یا پیش‌فرض.
 */
export function enrollmentClosedMessage(settings: Record<string, string>): string {
  return settings['enrollment.closedMessage'] || 'مهلت ثبت‌نام/خرید سهام به پایان رسیده است.'
}

// ────────────────────────────────────────────────────────────────────────────
// دریافت تنظیمات enrollment از دیتابیس (بدون ensureSystemSettings برای کارایی)
// ────────────────────────────────────────────────────────────────────────────

const ENROLLMENT_KEYS = [
  'enrollment.deadlineDate',
  'enrollment.closeRegistration',
  'enrollment.closePurchase',
  'enrollment.closedMessage',
] as const

const ENROLLMENT_DEFAULTS: Record<string, string> = {
  'enrollment.deadlineDate': '',
  'enrollment.closeRegistration': 'false',
  'enrollment.closePurchase': 'false',
  'enrollment.closedMessage': 'مهلت ثبت‌نام/خرید سهام به پایان رسیده است.',
}

export async function getEnrollmentSettings(): Promise<Record<string, string>> {
  const rows = await db.systemSetting.findMany({
    where: { key: { in: [...ENROLLMENT_KEYS] } },
    select: { key: true, value: true },
  })
  const map: Record<string, string> = { ...ENROLLMENT_DEFAULTS }
  for (const r of rows) map[r.key] = r.value
  return map
}

// ────────────────────────────────────────────────────────────────────────────
// پاسخ استاندارد 403 برای مسیرهای محدودشده
// ────────────────────────────────────────────────────────────────────────────

export function enrollmentClosedResponse(message: string) {
  return NextResponse.json(
    { success: false, code: 'ENROLLMENT_CLOSED', error: message },
    { status: 403 },
  )
}
