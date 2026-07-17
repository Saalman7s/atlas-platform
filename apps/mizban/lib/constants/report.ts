export const REPORT_SECTION_IDS = [
  'overview',
  'funnel',
  'presence',
  'traffic',
  'meals',
  'geo',
  'deposits',
  'vehicles',
  'cards',
  'survey',
  'repeatGuests',
  'issues',
] as const

export type ReportSectionId = (typeof REPORT_SECTION_IDS)[number]

export const reportSectionLabels: Record<ReportSectionId, string> = {
  overview: 'نمای کلی',
  funnel: 'قیف ثبت‌نام',
  presence: 'حضور و تردد',
  traffic: 'ترافیک ورود/خروج',
  meals: 'وعده‌های پذیرایی‌شده',
  geo: 'جغرافیای میهمانان',
  deposits: 'امانات',
  vehicles: 'خودروها',
  cards: 'کارت‌های تردد',
  survey: 'نظرسنجی',
  repeatGuests: 'میهمانان تکراری',
  issues: 'کسری‌ها و مشکلات',
}

/** بخش‌هایی که هرگز در خروجی اجتماعی (استوری/مربع) نمایش داده نمی‌شوند — طبق سند، issues مدیریتی است. */
export const SOCIAL_EXCLUDED_SECTIONS: ReadonlySet<ReportSectionId> = new Set(['issues'])

/** آستانه‌های ثابتِ نام‌دار برای دسته‌بندی بازه‌ی اقامت (بخش presence) */
export const STAY_HALF_DAY_MAX_HOURS = 12
export const STAY_ONE_DAY_MAX_HOURS = 24
