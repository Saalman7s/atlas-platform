import { db } from '@/lib/db'
import { DEFAULT_SYSTEM_SETTINGS } from '@/lib/constants/settings'

export async function ensureSystemSettings() {
  const count = await db.systemSetting.count()
  if (count > 0) return

  await db.systemSetting.createMany({
    data: DEFAULT_SYSTEM_SETTINGS.map((item) => ({
      ...item,
      updatedBy: null,
    })),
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
