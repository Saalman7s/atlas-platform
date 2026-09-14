/**
 * ورودی‌های کاربر برای تاریخ تولد در فرم‌های احراز هویت جلالی‌اند (`YYYY/MM/DD`، همان‌چیزی که
 * به زحل می‌رود)، ولی `Personnel.birthDate` یک ستون میلادی (`DateTime`) است. `new Date('1370/01/01')`
 * را به‌اشتباه به‌عنوان سال میلادی ۱۳۷۰ پارس می‌کند — این تابع تبدیل درست را با `@atlas/persian-date`
 * انجام می‌دهد تا snapshotِ ذخیره‌شده (`identityVerifiedBirthDate`) بعداً با
 * `toJalaliBirthDate(personnel.birthDate)` هم‌خوان از آب دربیاید.
 */
import { toGregorian } from '@atlas/persian-date'
import { toLatinDigits } from '@atlas/kyc/utils'

export function jalaliBirthDateToGregorian(jalali: string): Date {
  const normalized = toLatinDigits(jalali).trim()
  const [year, month, day] = normalized.split('/').map(Number)
  const gregorian = toGregorian(year, month, day)
  return new Date(Date.UTC(gregorian.year, gregorian.month - 1, gregorian.day))
}
