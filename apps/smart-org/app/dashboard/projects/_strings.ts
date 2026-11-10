// رشته‌های فارسی و قالب‌بندی عدد ی بخش پروژه‌ها — همه‌ی رشته‌ها این‌جا، نه i18n/**
// (همان قاعده‌ی `app/dashboard/users/_strings.ts`).

/** وضعیت‌های `Project` ی ERPNext — کلید همان مقدار سرور می‌ماند. */
export const PROJECT_STATUS_LABELS: Record<string, string> = {
  Open: 'باز',
  Completed: 'انجام‌شده',
  Cancelled: 'لغو‌شده',
}

export const PROJECT_STATUS_OPTIONS = ['Open', 'Completed', 'Cancelled'] as const

/** رقم لاتین ⇒ رقم فارسی. */
export function toPersianDigits(value: string): string {
  return value.replace(/[0-9]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d])
}

const faNumber = new Intl.NumberFormat('fa-IR')

export function formatCount(n: number): string {
  return faNumber.format(n)
}

/** ساعت با یک رقم اعشار و رقم فارسی — «۱۲٫۵ ساعت» برای عدد ERP. */
export function formatHours(hours: number): string {
  const rounded = Math.round(hours * 10) / 10
  return faNumber.format(rounded)
}

export function formatPercent(p: number): string {
  return `${faNumber.format(Math.round(p))}٪`
}
