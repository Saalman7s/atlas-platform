/** خواندن کلیدهای گروه `identity` از `SystemSetting` (سند IDENTITY_VERIFICATION.md §۷.۲) */
import type { AtlasRole } from '@atlas/auth'
import { db } from '@/lib/db'
import { DEFAULT_SYSTEM_SETTINGS } from '@/lib/constants/settings'

/** نقش‌های مجاز عملیات مدیریتی احراز هویت (§۷.۷) — هم‌ارز `ROSTER_IMPORT_ROLES` */
export const IDENTITY_ADMIN_ROLES: AtlasRole[] = ['SUPER_ADMIN', 'ADMIN', 'ORGANIZATION_ADMIN']

export type IdentityMode = 'off' | 'shadow' | 'enforce'

function defaultFor(key: string): string {
  return DEFAULT_SYSTEM_SETTINGS.find((s) => s.key === key)?.value ?? 'off'
}

function toMode(value: string): IdentityMode {
  return value === 'shadow' || value === 'enforce' ? value : 'off'
}

async function readSetting(key: string): Promise<string> {
  const row = await db.systemSetting.findUnique({ where: { key } })
  return row?.value ?? defaultFor(key)
}

/**
 * احراز هویت در ثبت‌نام همیشه `enforce` است (registration-v2، PACK.md تصمیم ۵، ۱۴۰۵/۰۸/۰۹) —
 * کلید `identity_mode_registration` دیگر برای مسیر ثبت‌نام خوانده نمی‌شود.
 */
export async function getIdentityModeRegistration(): Promise<'enforce'> {
  return 'enforce'
}

export async function getIdentityModeSharePurchase(): Promise<IdentityMode> {
  return toMode(await readSetting('identity_mode_share_purchase'))
}

export async function getRosterEnforceSharePurchase(): Promise<boolean> {
  return (await readSetting('roster_enforce_share_purchase')) === 'true'
}
