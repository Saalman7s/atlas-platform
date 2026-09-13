import { db } from '@/lib/db'
import { DEFAULT_SYSTEM_SETTINGS } from '@/lib/constants/settings'

export async function ensureSystemSettings() {
  const existing = await db.systemSetting.findMany({ select: { key: true } })
  const existingKeys = new Set(existing.map((item) => item.key))
  const missing = DEFAULT_SYSTEM_SETTINGS.filter((item) => !existingKeys.has(item.key))
  if (missing.length === 0) return

  // دیتابیس‌های موجود هم کلیدهای جدید (مثلاً گروه identity) را idempotent دریافت می‌کنند
  await db.systemSetting.createMany({
    data: missing.map((item) => ({
      ...item,
      updatedBy: null,
    })),
    skipDuplicates: true,
  })
}

export async function getSettingsMap() {
  await ensureSystemSettings()
  const settings = await db.systemSetting.findMany({ orderBy: [{ group: 'asc' }, { key: 'asc' }] })
  return settings.reduce<Record<string, string>>((acc, item) => {
    acc[item.key] = item.value
    return acc
  }, {})
}

/**
 * دریافت نرخ کارمزد خدمات از تنظیمات سامانه
 * @returns نرخ کارمزد (مثلاً 0.02 برای 2%)
 */
export async function getServiceFeeRate(): Promise<number> {
  const setting = await db.systemSetting.findUnique({ where: { key: 'service_fee_rate' } })
  if (!setting) return 0.02 // مقدار پیش‌فرض 2%
  const rate = parseFloat(setting.value)
  return isNaN(rate) ? 0.02 : rate
}

export async function getSettingsByGroup() {
  await ensureSystemSettings()
  const settings = await db.systemSetting.findMany({ orderBy: [{ group: 'asc' }, { key: 'asc' }] })
  return settings.reduce<Record<string, typeof settings>>((acc, item) => {
    if (!acc[item.group]) acc[item.group] = []
    acc[item.group].push(item)
    return acc
  }, {})
}
