/** خواندن کلیدهای گروه `shares` از `SystemSetting` (الگوی `lib/identity/settings.ts`) */
import { db } from '@/lib/db'
import { DEFAULT_SHARE_MAX_QUANTITY, DEFAULT_SHARE_MIN_QUANTITY } from '@/lib/utils/shares'

export interface ShareSettings {
  /** کارمزد صدور سهام (ریال) — `null` یعنی تنظیم در پایگاه داده تعریف نشده یا نامعتبر است */
  issuanceFee: number | null
  minQuantity: number
  maxQuantity: number
}

const SHARE_SETTING_KEYS = ['shares.issuanceFee', 'shares.minQuantity', 'shares.maxQuantity'] as const

function parseIntOrFallback(value: string | undefined, fallback: number, min: number): number {
  if (value === undefined) return fallback
  const n = Number(value)
  return Number.isInteger(n) && n >= min ? n : fallback
}

/**
 * کارمزد صدور: بدون هیچ fallback عددی — کلید غایب/خالی/نامعتبر → `null`.
 * خریدار پشت null در `purchase/route.ts` با پیام فارسی متوقف می‌شود.
 */
function parseIssuanceFee(value: string | undefined): number | null {
  if (value === undefined || value === '') return null
  const n = Number(value)
  return Number.isInteger(n) && n >= 0 ? n : null
}

/** کارمزد غایب/نامعتبر → `issuanceFee: null`؛ بقیهٔ فیلدها → fallback به ثابت‌های `lib/utils/shares.ts` */
export async function getShareSettings(): Promise<ShareSettings> {
  const rows = await db.systemSetting.findMany({ where: { key: { in: [...SHARE_SETTING_KEYS] } } })
  const map = new Map(rows.map((row) => [row.key, row.value]))

  const issuanceFee = parseIssuanceFee(map.get('shares.issuanceFee'))
  const minQuantity = parseIntOrFallback(map.get('shares.minQuantity'), DEFAULT_SHARE_MIN_QUANTITY, 1)
  let maxQuantity = parseIntOrFallback(map.get('shares.maxQuantity'), DEFAULT_SHARE_MAX_QUANTITY, 1)
  // ایمنی: تنظیم ناهم‌خوان (که PUT /api/settings باید جلویش را بگیرد) سقف را زیر حداقل نمی‌آورد
  if (maxQuantity < minQuantity) maxQuantity = minQuantity

  return { issuanceFee, minQuantity, maxQuantity }
}
