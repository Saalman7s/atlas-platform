// نگهبان سروری کلید «سامانه اعتبار» — سنجیده با الگوی apps/etebar/lib/identity/settings.ts
// (readSetting + defaultFor روی DEFAULT_SYSTEM_SETTINGS)؛ `getSettingsMap()` عمداً صدا زده
// نمی‌شود چون `ensureSystemSettings` می‌زند و برای هر رندر/هر route گران است.
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { DEFAULT_SYSTEM_SETTINGS } from '@/lib/constants/settings'
import { isCreditLockedFor } from './rules'

export { isCreditLockedFor, landingCreditAction } from './rules'
export type { LandingCreditAction, LandingCreditActionInput } from './rules'
export { CREDIT_COMING_SOON } from './content'
export type { ComingSoonContent } from './content'

const CREDIT_MODULE_ENABLED_KEY = 'creditModule.enabled'

function defaultFor(key: string): string {
  return DEFAULT_SYSTEM_SETTINGS.find((s) => s.key === key)?.value ?? 'false'
}

/** آیا کلید `creditModule.enabled` روشن است؟ پیش‌فرض (بی ردیف در دیتابیس) = خاموش. */
export async function isCreditModuleEnabled(): Promise<boolean> {
  const row = await db.systemSetting.findUnique({ where: { key: CREDIT_MODULE_ENABLED_KEY } })
  const value = row?.value ?? defaultFor(CREDIT_MODULE_ENABLED_KEY)
  return value === 'true'
}

/** آیا سامانه اعتبار برای این کاربر قفل است؟ (خاموش ⇒ فقط `SUPER_ADMIN` باز است) */
export async function isCreditLocked(user: { role: string }): Promise<boolean> {
  return isCreditLockedFor(user.role, await isCreditModuleEnabled())
}

/** پاسخ ۴۰۳ ی یکسان برای همهٔ APIهای بسته‌شدهٔ اعتبار — کد `CREDIT_MODULE_DISABLED`. */
export function creditModuleDisabledResponse(): NextResponse {
  return NextResponse.json(
    { success: false, code: 'CREDIT_MODULE_DISABLED', error: 'سامانه اعتبار فعلاً فعال نیست.' },
    { status: 403 },
  )
}
