import { z } from 'zod'

export const updateSettingSchema = z.object({
  key: z.string().min(1),
  value: z.string(),
})

export const bulkUpdateSettingsSchema = z.object({
  settings: z.array(updateSettingSchema).min(1),
})

export type BulkUpdateSettingsValues = z.infer<typeof bulkUpdateSettingsSchema>

/**
 * اعتبارسنجی معنایی گروه `shares` هنگام ذخیره (PUT /api/settings) — پیام فارسی با نام فیلد،
 * نه خطای خام Zod. `CreditSettingsForm` هر بار همهٔ آیتم‌های یک گروه را با هم می‌فرستد، پس
 * min/max هر دو همزمان در `items` هستند.
 */
export function validateSharesSettingsUpdate(items: { key: string; value: string }[]): string | null {
  const map = new Map(items.map((item) => [item.key, item.value]))
  const issuanceFee = map.get('shares.issuanceFee')
  const minQuantity = map.get('shares.minQuantity')
  const maxQuantity = map.get('shares.maxQuantity')

  if (issuanceFee !== undefined) {
    const n = Number(issuanceFee)
    if (!Number.isInteger(n) || n < 0) return 'کارمزد صدور سهام باید عدد صحیح و بزرگ‌تر یا مساوی صفر باشد'
  }
  if (minQuantity !== undefined) {
    const n = Number(minQuantity)
    if (!Number.isInteger(n) || n < 1) return 'حداقل تعداد سهم هر عضو باید عدد صحیح و حداقل ۱ باشد'
  }
  if (maxQuantity !== undefined) {
    const n = Number(maxQuantity)
    if (!Number.isInteger(n) || n < 1) return 'سقف تعداد سهم هر عضو باید عدد صحیح و حداقل ۱ باشد'
  }
  if (minQuantity !== undefined && maxQuantity !== undefined && Number(maxQuantity) < Number(minQuantity)) {
    return 'سقف تعداد سهم هر عضو نمی‌تواند کمتر از حداقل تعداد سهم باشد'
  }
  return null
}
