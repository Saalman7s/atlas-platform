/** خواندن کلیدهای گروه `shares` از `SystemSetting` (الگوی `lib/identity/settings.ts`) */
import { db } from '@/lib/db'
import { DEFAULT_SHARE_ISSUANCE_FEE_RIAL, DEFAULT_SHARE_MAX_QUANTITY, DEFAULT_SHARE_MIN_QUANTITY } from '@/lib/utils/shares'

export interface ShareSettings {
  issuanceFee: number
  minQuantity: number
  maxQuantity: number
}

const SHARE_SETTING_KEYS = ['shares.issuanceFee', 'shares.minQuantity', 'shares.maxQuantity'] as const

function parseIntOrFallback(value: string | undefined, fallback: number, min: number): number {
  if (value === undefined) return fallback
  const n = Number(value)
  return Number.isInteger(n) && n >= min ? n : fallback
}

/** مقدار نامعتبر/غایب → fallback به ثابت‌های `lib/utils/shares.ts` (رفتار امروز، بدون تغییر) */
export async function getShareSettings(): Promise<ShareSettings> {
  const rows = await db.systemSetting.findMany({ where: { key: { in: [...SHARE_SETTING_KEYS] } } })
  const map = new Map(rows.map((row) => [row.key, row.value]))

  const issuanceFee = parseIntOrFallback(map.get('shares.issuanceFee'), DEFAULT_SHARE_ISSUANCE_FEE_RIAL, 0)
  const minQuantity = parseIntOrFallback(map.get('shares.minQuantity'), DEFAULT_SHARE_MIN_QUANTITY, 1)
  let maxQuantity = parseIntOrFallback(map.get('shares.maxQuantity'), DEFAULT_SHARE_MAX_QUANTITY, 1)
  // ایمنی: تنظیم ناهم‌خوان (که PUT /api/settings باید جلویش را بگیرد) سقف را زیر حداقل نمی‌آورد
  if (maxQuantity < minQuantity) maxQuantity = minQuantity

  return { issuanceFee, minQuantity, maxQuantity }
}
