// تنظیمات ثبت‌نام خارج از فهرست پرسنل — registration-v2 PACK.md «قرارداد مشترک کارت‌ها».
// الگوی `lib/settings/enrollment-deadline.ts:80-102` (KEYS + DEFAULTS + یک findMany با
// key: { in: … }) — نه الگوی تک‌کلیدی `lib/identity/settings.ts` (findUnique به ازای هر کلید).
import { db } from '@/lib/db'

const OFF_ROSTER_KEYS = ['registration.allowOffRoster', 'registration.offRosterApproval'] as const

const OFF_ROSTER_DEFAULTS: Record<string, string> = {
  'registration.allowOffRoster': 'false',
  'registration.offRosterApproval': 'ADMIN',
}

export async function getOffRosterSettings(): Promise<Record<string, string>> {
  const rows = await db.systemSetting.findMany({
    where: { key: { in: [...OFF_ROSTER_KEYS] } },
    select: { key: true, value: true },
  })
  const map: Record<string, string> = { ...OFF_ROSTER_DEFAULTS }
  for (const r of rows) map[r.key] = r.value
  return map
}

// ────────────────────────────────────────────────────────────────────────────
// توابع خالص (pure) — ورودی map تنظیمات از دیتابیس، بی دیتابیس قابل تست
// ────────────────────────────────────────────────────────────────────────────

/** آیا ثبت‌نام خارج از فهرست پرسنل فعال است؟ پیش‌فرض خاموش. */
export function isOffRosterAllowed(settings: Record<string, string>): boolean {
  return settings['registration.allowOffRoster'] === 'true'
}

export type OffRosterApprovalMode = 'NONE' | 'ADMIN'

/** حالت تأیید ثبت‌نام خارج از فهرست — هر مقدار غیر از `'NONE'` (ناشناخته، خالی، …) پیش‌فرض `'ADMIN'`. */
export function offRosterApprovalMode(settings: Record<string, string>): OffRosterApprovalMode {
  return settings['registration.offRosterApproval'] === 'NONE' ? 'NONE' : 'ADMIN'
}
