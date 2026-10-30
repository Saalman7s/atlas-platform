/**
 * فیلدهای الزامی «فرم درخواست عضویت در تعاونی» — پیش‌نیاز فعال‌شدن خرید سهم.
 * منبع: فرم کاغذی عضویت تعاونی مصرف کارکنان شرکت گاز خراسان رضوی.
 *
 * SHAREHOLDER_REGISTER.md §۳.۳/۰.۱ (تصمیم کاربر): «محل صدور» جایگزین «محل تولد» شد
 * (`birthPlace` برای سابقه در schema می‌ماند، ولی دیگر فرم عضویت نیست) و «محل خدمت» اضافه شد.
 *
 * dashboard-polish E: `province`/`city` عمداً در این فهرست **نیستند**. اعضای قدیمی فقط `address` تک‌خطی دارند؛
 * اگر استان/شهر الزامی می‌شد همه‌شان یک‌شبه «ناقص» می‌شدند و اثر انگشت `profileConfirmedHash`
 * (که روی همین کلیدها ساخته می‌شود) تأییدهای قبلی را باطل می‌کرد. الزام استان/شهر فقط در فرم تازه
 * (صفحهٔ تکمیل اطلاعات) اعمال می‌شود؛ هر ذخیره‌ای هم خودش `profileConfirmedAt` را پاک می‌کند.
 */
export const PROFILE_REQUIRED_FIELDS = {
  fatherName: 'نام پدر',
  birthDate: 'تاریخ تولد',
  idBookletNumber: 'شماره شناسنامه',
  idIssuePlace: 'محل صدور',
  workPlace: 'محل خدمت در شرکت گاز',
  mobile: 'تلفن همراه',
  address: 'آدرس منزل',
  postalCode: 'کد پستی',
  emergencyPhone: 'تلفن ضروری',
  nationalCode: 'کد ملی',
  idBookletImageUrl: 'تصویر شناسنامه',
  nationalCardImageUrl: 'تصویر کارت ملی',
} as const

export type ProfileRequiredField = keyof typeof PROFILE_REQUIRED_FIELDS

export type ProfileSubset = Partial<Record<ProfileRequiredField, unknown>>

/** فیلدهای الزامی خالی این پرسنل را برمی‌گرداند (برچسب فارسی، برای نمایش به کاربر) */
export function getMissingProfileFields(personnel: ProfileSubset): string[] {
  return (Object.keys(PROFILE_REQUIRED_FIELDS) as ProfileRequiredField[])
    .filter((field) => {
      const value = personnel[field]
      return value == null || value === ''
    })
    .map((field) => PROFILE_REQUIRED_FIELDS[field])
}

export function isProfileComplete(personnel: ProfileSubset): boolean {
  return getMissingProfileFields(personnel).length === 0
}
