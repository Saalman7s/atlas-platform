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

/** آستانه‌های ثابتِ نام‌دار برای دسته‌بندی بازه‌ی اقامت (بخش presence) */
export const STAY_HALF_DAY_MAX_HOURS = 12
export const STAY_ONE_DAY_MAX_HOURS = 24

/** المان‌های بصری قابل‌انتخاب برای کارت خروجی اجتماعی (استوری/مربع) — هرکدام یک ویجت مستقل است، نه یک بخش کامل گزارش. */
export const SOCIAL_WIDGET_IDS = [
  'totals',
  'gender',
  'ageGroup',
  'funnelRate',
  'presenceAvg',
  'stayBuckets',
  'mealsTotal',
  'geoTop',
  'surveyScore',
  'surveyParticipation',
  'logistics',
  'repeatGuests',
] as const

export type SocialWidgetId = (typeof SOCIAL_WIDGET_IDS)[number]

export const socialWidgetLabels: Record<SocialWidgetId, string> = {
  totals: 'کل میهمانان و گروه‌ها',
  gender: 'ترکیب جنسیتی',
  ageGroup: 'رده‌ی سنی',
  funnelRate: 'نرخ تبدیل ثبت‌نام',
  presenceAvg: 'میانگین مدت حضور',
  stayBuckets: 'بازه‌ی اقامت',
  mealsTotal: 'وعده‌های پذیرایی‌شده',
  geoTop: 'استان‌های پرورودی',
  surveyScore: 'میانگین رضایت',
  surveyParticipation: 'نرخ مشارکت نظرسنجی',
  logistics: 'امانات، خودرو و کارت‌ها',
  repeatGuests: 'میهمانان تکراری',
}

/** پیش‌فرضِ انتخاب هنگام اولین ورود به قالب اجتماعی (اگر داده‌اش موجود باشد) */
export const SOCIAL_WIDGET_DEFAULT_ORDER: SocialWidgetId[] = [
  'totals',
  'gender',
  'funnelRate',
  'presenceAvg',
  'stayBuckets',
  'surveyScore',
  'surveyParticipation',
  'ageGroup',
]

/** چند ویجت در هر صفحه‌ی خروجی اجتماعی جا می‌شود؛ مازاد به صفحه‌ی بعد می‌رود. */
export const SOCIAL_WIDGETS_PER_PAGE = 4
