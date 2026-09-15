/**
 * نوشتن نتیجهٔ احراز هویت موفق روی `Personnel` — تنها منبع برای همهٔ مسیرها (ثبت‌نام شاغل و
 * بازنشسته، استعلام پروفایل، استعلام مجدد مدیر، تلاش دوبارهٔ خرید سهم، اعمال نام ثبت احوال).
 *
 * ثبت احوال مرجع است (تصمیم کاربر ۱۴۰۵/۰۶/۲۴): بعد از تطبیق، نام/نام خانوادگی/نام پدر رکورد
 * نسخهٔ **نرمال‌شدهٔ** ثبت احوال می‌شود (قابل جست‌وجو، «ي»→«ی»)، و نسخهٔ **خام** همان پاسخ در
 * `registry*` کنارش می‌ماند تا برای اتاق تعاون هر کدام که پذیرفته شد ارسال شود. تاریخ تولد و
 * کد ملی هم همان مقدار تأییدشده می‌شوند — وگرنه snapshot بلافاصله با رکورد ناهم‌خوان است.
 */
import type { Prisma } from '@prisma/etebar-client'
import { normalizePersianText } from '@atlas/excel-import'
import { normalizeNationalCode, toJalaliBirthDate } from '@atlas/kyc/utils'
import { jalaliBirthDateToGregorian } from './jalali-birth-date'

export interface RegistryNames {
  firstName: string
  lastName: string
  fatherName: string | null
}

export interface VerifiedPersonnelInput {
  nationalCode: string
  /** رشتهٔ جلالی ورودی کاربر یا `Date` ذخیره‌شدهٔ رکورد */
  birthDate: string | Date
  /** `null` یعنی شاهکار بخشی از این احراز نبود — snapshot موبایل دست نمی‌خورد */
  mobile: string | null
  /** `null` یعنی نام ثبت احوال در دسترس نیست (مثلاً «قبلاً تأیید شده») — نام رکورد دست نمی‌خورد */
  registry: RegistryNames | null
  now?: Date
}

export function normalizedRegistryNames(registry: RegistryNames): RegistryNames {
  return {
    firstName: normalizePersianText(registry.firstName),
    lastName: normalizePersianText(registry.lastName),
    fatherName: registry.fatherName ? normalizePersianText(registry.fatherName) : null,
  }
}

export function verifiedPersonnelData(input: VerifiedPersonnelInput): Prisma.PersonnelUncheckedUpdateInput {
  const now = input.now ?? new Date()
  const nationalCode = normalizeNationalCode(input.nationalCode)
  const jalaliBirthDate = toJalaliBirthDate(input.birthDate)
  const birthDate = typeof input.birthDate === 'string' ? jalaliBirthDateToGregorian(input.birthDate) : input.birthDate

  const data: Prisma.PersonnelUncheckedUpdateInput = {
    nationalCode,
    birthDate,
    identityVerifiedAt: now,
    identityVerifiedNationalCode: nationalCode,
    identityVerifiedBirthDate: jalaliBirthDate,
  }

  if (input.mobile) {
    data.mobileVerifiedAt = now
    data.mobileVerifiedNumber = input.mobile
    data.mobileVerifiedNationalCode = nationalCode
  }

  if (input.registry) {
    const normalized = normalizedRegistryNames(input.registry)
    data.firstName = normalized.firstName
    data.lastName = normalized.lastName
    data.registryFirstName = input.registry.firstName
    data.registryLastName = input.registry.lastName
    data.registryFatherName = input.registry.fatherName
    if (normalized.fatherName) data.fatherName = normalized.fatherName
  }

  return data
}

/** نام کامل برای `User.name` و ActivityLog؛ `null` اگر ثبت احوال نامی نداد */
export function registryFullName(registry: RegistryNames | null): string | null {
  if (!registry) return null
  const { firstName, lastName } = normalizedRegistryNames(registry)
  return `${firstName} ${lastName}`
}

/** متن ActivityLog وقتی نام رکورد با ثبت احوال عوض شد؛ `null` اگر عملاً تغییری نبود */
export function registryNameChangeDescription(
  before: { firstName: string; lastName: string; fatherName: string | null },
  registry: RegistryNames | null,
): string | null {
  if (!registry) return null
  const after = normalizedRegistryNames(registry)
  const changed =
    before.firstName !== after.firstName ||
    before.lastName !== after.lastName ||
    (after.fatherName != null && before.fatherName !== after.fatherName)
  if (!changed) return null
  return `اصلاح نام با ثبت احوال: «${before.firstName} ${before.lastName}» ← «${after.firstName} ${after.lastName}»`
}

/** `IdentityCheck` → `RegistryNames` (برای مسیرهایی که نتیجه را بعد از OTP از دیتابیس می‌خوانند) */
export function registryFromCheck(row: {
  registryFirstName?: string | null
  registryLastName?: string | null
  registryFatherName?: string | null
} | null | undefined): RegistryNames | null {
  if (!row?.registryFirstName || !row.registryLastName) return null
  return { firstName: row.registryFirstName, lastName: row.registryLastName, fatherName: row.registryFatherName ?? null }
}
