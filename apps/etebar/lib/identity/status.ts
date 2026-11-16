/**
 * محاسبهٔ وضعیت احراز هویت (سند IDENTITY_VERIFICATION.md §۶.۳) — توابع خالص، بدون Prisma.
 *
 * وضعیت روی `Personnel` snapshot مقدارهای تأییدشده است، نه یک flag: هر مسیری که کد ملی/تاریخ
 * تولد/موبایل را عوض کند، بدون کد اضافه `isIdentityCurrent`/`isMobileCurrent` را باطل می‌کند.
 */
import { normalizeNationalCode, toJalaliBirthDate } from '@atlas/kyc/utils'

export interface IdentitySnapshotPersonnel {
  nationalCode: string | null
  birthDate: Date | string | null
  mobile: string | null
  identityVerifiedAt: Date | null
  identityVerifiedNationalCode: string | null
  identityVerifiedBirthDate: string | null
  mobileVerifiedAt: Date | null
  mobileVerifiedNumber: string | null
  mobileVerifiedNationalCode: string | null
  identityReviewStatus: 'NONE' | 'NEEDS_REVIEW' | 'RESOLVED'
}

export function isIdentityCurrent(p: IdentitySnapshotPersonnel): boolean {
  if (!p.identityVerifiedAt || !p.nationalCode || !p.birthDate) return false
  return (
    p.identityVerifiedNationalCode === normalizeNationalCode(p.nationalCode) &&
    p.identityVerifiedBirthDate === toJalaliBirthDate(p.birthDate)
  )
}

export function isMobileCurrent(p: IdentitySnapshotPersonnel): boolean {
  if (!p.mobileVerifiedAt || !p.nationalCode || !p.mobile) return false
  return (
    p.mobileVerifiedNumber === p.mobile &&
    p.mobileVerifiedNationalCode === normalizeNationalCode(p.nationalCode)
  )
}

/**
 * نام پدر بعد از احراز فقط با مدیر عوض می‌شود (SHAREHOLDER_REGISTER.md §۵.۳) — ولی فقط وقتی مقداری
 * برای حفظ هست. ثبت احوال بی نام پدر (یا mock) وگرنه فیلد الزامی پروفایل را برای همیشه خالی و
 * خرید سهم را بسته نگه می‌داشت.
 */
export function isFatherNameLocked(p: IdentitySnapshotPersonnel & { fatherName: string | null }): boolean {
  return isIdentityCurrent(p) && !!p.fatherName?.trim()
}

/**
 * قفل فیلد کد ملی (ETB-M24 — قفل مستقل شاهکار/ثبت احوال، درخواست سعید): کد ملی بین دو چک
 * مشترک است (شاهکار = موبایل+کد ملی، ثبت احوال = کد ملی+تاریخ تولد)، پس به‌محض تأیید **هرکدام**
 * قفل می‌شود، نه فقط ثبت احوال. فیلد غیرمشترکِ چکِ هنوز ناموفق (موبایل یا تاریخ تولد) باز می‌ماند
 * تا کاربر بتواند دوباره تلاش کند — یک چکِ تأییدشده هرگز به‌خاطر شکست چک دیگر دوباره اجرا نمی‌شود.
 */
export function isNationalCodeLocked(p: IdentitySnapshotPersonnel): boolean {
  return isIdentityCurrent(p) || isMobileCurrent(p)
}

export type IdentityStatus = 'VERIFIED' | 'UNVERIFIED' | 'NEEDS_REVIEW'

/** `NEEDS_REVIEW` مقدم است — حتی اگر snapshot موبایل/کد ملی هم‌خوان باشد */
export function getIdentityStatus(p: IdentitySnapshotPersonnel): IdentityStatus {
  if (p.identityReviewStatus === 'NEEDS_REVIEW') return 'NEEDS_REVIEW'
  return isIdentityCurrent(p) && isMobileCurrent(p) ? 'VERIFIED' : 'UNVERIFIED'
}
